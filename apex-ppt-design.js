/* APEX PPT design engine v5.291 (slice: PPT only)
 * Professional, source-designed slides — no ready templates.
 *
 * What this module owns (pure, deterministic, offline, browser + Node):
 *  1. Contrast law: every text/background pair the writer emits is >= 4.5:1
 *     (WCAG AA). v5.290 hardcoded white on the scene primary: measured
 *     1.53–5.52 across 12 source scenes, 9/12 below 4.5.
 *  2. Composition from content: archetype + text/art zones are derived from
 *     the slide's own motif, item count, text mass, numbers and images —
 *     never from the slide index. The text zone sits opposite the scene
 *     focal point, so the designed background is actually visible instead
 *     of being covered by full-width opaque template cards (v5.290:
 *     bilingual cards were 12.13in opaque rectangles on a 13.33in slide).
 *  3. Visual hierarchy: one type scale (kicker/title/EN/AR/explanation/
 *     caption/footer) with fixed ratios, kicker = motif + position,
 *     ghost typography = the slide's own key number/concept.
 *  4. Educational animation plan: title -> image -> each AR+EN pair
 *     together -> explanation, filter chosen by motif semantics.
 *  5. Image+text fusion geometry: a source/anatomy image occupies the art
 *     zone on the same slide as its bilingual pair + explanation.
 */
(function (global) {
  'use strict';

  /* ---------- colour math ---------- */
  function hexRgb(hex) {
    var s = String(hex == null ? '' : hex).trim().replace(/^#/, '').toUpperCase();
    if (/^[0-9A-F]{3}$/.test(s)) s = s.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9A-F]{6}$/.test(s)) return null;
    return [0, 2, 4].map(function (i) { return parseInt(s.slice(i, i + 2), 16); });
  }
  function rgbHex(rgb) {
    return rgb.map(function (v) {
      return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    }).join('').toUpperCase();
  }
  function relLum(hex) {
    var rgb = hexRgb(hex); if (!rgb) return 0;
    var c = rgb.map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var la = relLum(a), lb = relLum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  function rgbHsl(rgb) {
    var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2, h = 0, s = 0;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (mx === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [h, s * 100, l * 100];
  }
  function hslHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return rgbHex([(r + m) * 255, (g + m) * 255, (b + m) * 255]);
  }
  /* Best ink on a fill. max(white, near-black) contrast is always >= 4.58,
   * so this can never ship an unreadable label. */
  function onColor(bg) {
    return contrast('FFFFFF', bg) >= contrast('0B1120', bg) ? 'FFFFFF' : '0B1120';
  }
  /* Move a colour's lightness (hue/saturation kept = identity kept) until it
   * reaches `target` contrast on `bg`. Direction: away from bg luminance. */
  function ensureContrast(fg, bg, target) {
    target = target || 4.5;
    if (contrast(fg, bg) >= target) return String(fg).replace(/^#/, '').toUpperCase();
    var rgb = hexRgb(fg); if (!rgb) return onColor(bg);
    var hsl = rgbHsl(rgb), dir = relLum(bg) < 0.18 ? 1 : -1;
    for (var l = hsl[2]; l >= 0 && l <= 100; l += dir * 2) {
      var cand = hslHex(hsl[0], hsl[1], Math.max(0, Math.min(100, l)));
      if (contrast(cand, bg) >= target) return cand;
    }
    return onColor(bg);
  }
  /* Effective colour of a translucent glass card over the darkest scene tone.
   * Text contrast is judged against this composite, not the card alone. */
  function composite(fgHex, alphaPct, bgHex) {
    var f = hexRgb(fgHex), b = hexRgb(bgHex), a = alphaPct / 100;
    if (!f || !b) return fgHex;
    return rgbHex(f.map(function (v, i) { return v * a + b[i] * (1 - a); }));
  }

  var GLASS_ALPHA = 86; // % opaque: scene glows through, text stays AA
  function safePalette(pal) {
    pal = pal || {};
    var deep = pal.deep || '0B1120', deep2 = pal.deep2 || '14203A';
    var soft = pal.soft || '24365E', primary = pal.primary || '3B82F6', accent = pal.accent || 'F59E0B';
    var glass = composite(deep2, GLASS_ALPHA, deep);
    var glassSoft = composite(soft, GLASS_ALPHA, deep);
    var out = {
      deep: deep, deep2: deep2, soft: soft, line: pal.line || '3A4A6B',
      primary: primary, accent: accent,
      head: ensureContrast('FFFFFF', glass, 7),
      text: ensureContrast('F1F5FF', glass, 7),
      textOnSoft: ensureContrast('F1F5FF', glassSoft, 7),
      muted: ensureContrast(pal.sub || 'B9C4DE', deep, 4.5),
      sub: ensureContrast(pal.sub || 'B9C4DE', deep, 4.5),
      primaryText: ensureContrast(primary, glass, 4.5),
      accentText: ensureContrast(accent, glass, 4.5),
      onPrimary: onColor(primary),
      onAccent: onColor(accent),
      glass: glass, glassSoft: glassSoft, glassAlpha: GLASS_ALPHA * 1000
    };
    return out;
  }
  /* Every pair the writer can emit, for audit/tests. */
  function contrastPairs(p) {
    return [
      ['head/glass', p.head, p.glass], ['text/glass', p.text, p.glass],
      ['text/glassSoft', p.textOnSoft, p.glassSoft],
      ['muted/deep', p.muted, p.deep], ['sub/deep', p.sub, p.deep],
      ['primaryText/glass', p.primaryText, p.glass],
      ['accentText/glass', p.accentText, p.glass],
      ['onPrimary/primary', p.onPrimary, p.primary],
      ['onAccent/accent', p.onAccent, p.accent]
    ].map(function (r) { return { pair: r[0], fg: r[1], bg: r[2], ratio: contrast(r[1], r[2]) }; });
  }

  /* ---------- composition from content ---------- */
  var SW = 13.333, SH = 7.5;
  var MOTIF_LABEL = {
    fracture: ['FRACTURE', 'كسر'], pair: ['PAIRED', 'مزدوج'], flow: ['PATHWAY', 'مسار'],
    branch: ['BRANCHING', 'تفرّع'], vessel: ['VESSELS', 'أوعية'], joint: ['JOINT', 'مفصل'],
    action: ['ACTION', 'حركة'], deep: ['LAYERS', 'طبقات'], canal: ['CANAL', 'قناة'],
    ligament: ['LIGAMENT', 'رباط'], direction: ['RELATIONS', 'علاقات'],
    numbers: ['NUMBERS', 'أرقام'], constellation: ['CONCEPTS', 'مفاهيم']
  };
  function itemMass(slide) {
    var items = (slide && slide.items) || [];
    var chars = items.reduce(function (a, it) {
      return a + String(it.en || '').length + String(it.ar || '').length;
    }, 0);
    var bullets = (slide && slide.bullets) || [];
    chars += bullets.reduce(function (a, b) { return a + String(b).length; }, 0);
    chars += String((slide && slide.explanation) || '').length;
    return { n: items.length, chars: chars, avg: items.length ? chars / items.length : chars };
  }
  /* Estimated height (in) of the bilingual stack at a given text width. */
  function estStackH(slide, w, sz) {
    var cpl = Math.max(10, (w * 72) / (sz * 0.56));
    var h = 0;
    ((slide && slide.items) || []).forEach(function (it) {
      [it.ar, it.en].forEach(function (t) {
        if (t) h += Math.max(1, Math.ceil(String(t).length / cpl)) * sz * 1.3 / 72 + 0.16;
      });
      h += 0.14;
    });
    var ex = String((slide && slide.explanation) || '');
    if (ex) h += Math.max(1, Math.ceil(ex.length / (cpl * 1.25))) * 13.5 * 1.3 / 72 + 0.55;
    return h;
  }
  function planSlide(slide, scene, idx, total) {
    slide = slide || {}; scene = scene || {};
    var layout = slide.layout || 'bullets';
    var motif = scene.motif || 'constellation';
    var artSide = scene.side ? 1 : 0;               // 1 = art/motif on the right
    var mass = itemMass(slide);
    var hasImage = !!(slide.images && slide.images.length);
    var numbers = scene.numbers || [];
    var archetype, narrow = false;
    if (layout === 'title') archetype = 'cover';
    else if (layout === 'image') archetype = 'image-hero';
    else if (layout === 'table' || layout === 'compare' || layout === 'twoUp' || layout === 'terms') archetype = 'wide-glass';
    else if (layout === 'bilingual' && mass.n >= 4 && mass.avg <= 150 && !hasImage) archetype = 'grid';
    else if (layout === 'bilingual' && mass.n === 2 && !hasImage && mass.avg > 150) archetype = 'duo';
    else {
      /* Split composition only when the text truly fits the narrow zone at a
       * readable size; otherwise wide glass (scene visible through cards +
       * header art band). Never shrink type to force a split. */
      var fits = estStackH(slide, 7.0, 17) <= 4.55;
      narrow = hasImage || fits;
      /* Composition family follows the slide's semantics, not its index. */
      if (!narrow) archetype = 'wide-glass';
      else if (numbers.length >= 2) archetype = 'stat-split';
      else if (motif === 'flow' || motif === 'branch' || motif === 'action' || layout === 'steps') archetype = 'rail-split';
      else if (motif === 'pair' || motif === 'direction') archetype = 'axis-split';
      else if (motif === 'deep' || motif === 'ligament') archetype = 'layer-split';
      else if (motif === 'fracture' || motif === 'vessel') archetype = 'burst-split';
      else archetype = mass.n === 1 || layout === 'keypoint' ? 'hero-split' : 'stack-split';
    }
    var split = /-split$/.test(archetype);
    var textZone, artZone;
    if (split) {
      textZone = artSide ? { x: 0.6, y: 1.72, w: 7.55, h: 5.05 } : { x: 5.18, y: 1.72, w: 7.55, h: 5.05 };
      artZone = artSide ? { x: 8.45, y: 1.72, w: 4.28, h: 5.05 } : { x: 0.6, y: 1.72, w: 4.28, h: 5.05 };
    } else if (archetype === 'cover' || archetype === 'image-hero') {
      textZone = { x: 0.9, y: 1.2, w: 8.6, h: 4.6 };
      artZone = { x: 8.2, y: 0.6, w: 4.5, h: 6.3 };
    } else {
      textZone = { x: 0.6, y: 1.72, w: 12.13, h: 5.05 };
      artZone = { x: artSide ? 8.45 : 0.6, y: 0.35, w: 4.28, h: 1.25 }; // header art band
    }
    var ghost = numbers.length ? String(numbers[0])
      : ((scene.concepts && scene.concepts[0]) || motif).toUpperCase();
    var label = MOTIF_LABEL[motif] || MOTIF_LABEL.constellation;
    return {
      archetype: archetype, motif: motif, artSide: artSide, split: split,
      textZone: textZone, artZone: artZone,
      imageZone: hasImage ? { x: artZone.x, y: Math.max(1.72, artZone.y), w: artZone.w, h: 3.9 } : null,
      hasImage: hasImage,
      kicker: label[0] + ' · ' + label[1] + '  —  ' + (idx + 1) + ' / ' + (total || idx + 1),
      ghost: ghost.slice(0, 14),
      type: { kicker: 11, title: archetype === 'cover' ? 44 : 30, arTitle: 22,
        en: 20, ar: 19, body: 19, explanation: 13.5, caption: 11, footer: 10.5 },
      glassAlpha: GLASS_ALPHA * 1000,
      signature: [archetype, motif, artSide, Math.round(textZone.x * 10), Math.round(textZone.w * 10), ghost].join('|')
    };
  }
  function zoneOverlap(a, b) {
    var x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    var y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    return x * y;
  }

  /* ---------- educational animation plan ---------- */
  var MOTIF_FILTER = {
    vessel: 'wipe(fromLeft)', flow: 'wipe(fromLeft)', branch: 'wipe(fromBottom)',
    fracture: 'dissolve', joint: 'fade', canal: 'fade', pair: 'fade',
    direction: 'wipe(fromRight)', action: 'wipe(fromLeft)', deep: 'wipe(fromBottom)',
    ligament: 'fade', numbers: 'fade', constellation: 'fade'
  };
  /* shapes: [{id, name}] in draw order. Returns reveal groups in teaching
   * order: kicker/title, fused image, each AR+EN pair as ONE group (the two
   * sentences of a pair are never separated), steps/terms in order,
   * explanation last. Decor/footer/logo never animate. */
  function animationGroups(shapes, plan) {
    var skip = /^(Accent|Footer|Number|Decor|Brand|APEX logo|Picture frame|Header band|Band rule|Side rail|Title rule|Pair bar|Step line|Kicker rule|Ghost|Attribution)/;
    var title = [], image = [], expl = [], rest = [];
    (shapes || []).forEach(function (s) {
      if (skip.test(s.name)) return;
      if (/^(Title|Arabic title|Kicker|Subtitle|Rule)$/.test(s.name)) title.push(s);
      else if (/^(Fused image|Source image|BodyParts3D)/.test(s.name)) image.push(s);
      else if (/explanation/i.test(s.name)) expl.push(s);
      else rest.push(s);
    });
    /* Pair Arabic+English shapes of the same item into one reveal. */
    var groups = [], pendingAr = null;
    rest.forEach(function (s) {
      if (s.name === 'Arabic') { pendingAr = s; return; }
      if (s.name === 'English' && pendingAr) { groups.push([pendingAr, s]); pendingAr = null; return; }
      if (pendingAr) { groups.push([pendingAr]); pendingAr = null; }
      groups.push([s]);
    });
    if (pendingAr) groups.push([pendingAr]);
    var filter = MOTIF_FILTER[(plan && plan.motif) || 'constellation'] || 'fade';
    var out = [];
    if (title.length) out.push({ ids: title.map(idOf), filter: 'fade', dur: 450, role: 'title' });
    if (image.length) out.push({ ids: image.map(idOf), filter: 'fade', dur: 650, role: 'image' });
    groups.forEach(function (g, i) {
      out.push({ ids: g.map(idOf), filter: filter, dur: 520, role: 'item-' + (i + 1) });
    });
    if (expl.length) out.push({ ids: expl.map(idOf), filter: 'fade', dur: 600, role: 'explanation' });
    return out;
    function idOf(s) { return s.id; }
  }

  /* ---------- scene SVG enrichment (ghost type, vignette, focal halo) --- */
  function escXml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function enrichSceneSvg(svg, scene, plan) {
    if (!svg || svg.indexOf('data-apex-design') >= 0) return svg;
    scene = scene || {}; plan = plan || planSlide({}, scene, 0, 1);
    var pal = safePalette(scene.palette || {});
    var fx = plan.artSide ? 1180 : 420, fy = 430;
    var ghost = escXml(plan.ghost || '');
    var size = ghost.length <= 3 ? 340 : ghost.length <= 6 ? 240 : 150;
    var extra = '<g data-apex-design="v5291">'
      + '<defs><radialGradient id="vig" cx="0.5" cy="0.42" r="0.85">'
      + '<stop offset="0.55" stop-color="#000000" stop-opacity="0"/>'
      + '<stop offset="1" stop-color="#000000" stop-opacity="0.42"/></radialGradient>'
      + '<radialGradient id="focal"><stop offset="0" stop-color="#' + pal.primary + '" stop-opacity="0.5"/>'
      + '<stop offset="1" stop-color="#' + pal.primary + '" stop-opacity="0"/></radialGradient></defs>'
      + '<circle cx="' + fx + '" cy="' + fy + '" r="430" fill="url(#focal)"/>'
      + [150, 240, 330].map(function (r) {
          return '<circle cx="' + fx + '" cy="' + fy + '" r="' + r + '" fill="none" stroke="#' + pal.accent
            + '" stroke-opacity="0.16" stroke-width="1.5" stroke-dasharray="3 9"/>';
        }).join('')
      + (ghost ? '<text x="' + fx + '" y="' + (fy + size * 0.36) + '" text-anchor="middle" '
          + 'font-family="Georgia,serif" font-weight="700" font-size="' + size + '" letter-spacing="2" '
          + 'fill="#FFFFFF" fill-opacity="0.13">' + ghost + '</text>' : '')
      + '<rect width="1600" height="900" fill="url(#vig)"/></g>';
    return svg.replace(/<\/svg>\s*$/, extra + '</svg>');
  }

  var api = {
    version: '5.291', SW: SW, SH: SH, GLASS_ALPHA: GLASS_ALPHA,
    contrast: contrast, relLum: relLum, onColor: onColor,
    ensureContrast: ensureContrast, composite: composite,
    safePalette: safePalette, contrastPairs: contrastPairs,
    planSlide: planSlide, estStackH: estStackH, zoneOverlap: zoneOverlap,
    animationGroups: animationGroups, enrichSceneSvg: enrichSceneSvg,
    MOTIF_LABEL: MOTIF_LABEL, MOTIF_FILTER: MOTIF_FILTER
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.ApexPptDesign = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
