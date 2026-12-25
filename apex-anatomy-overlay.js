(function() {
  "use strict";
  if (window.ApexAnatomyOverlay) return;
  var CFG = Object.assign({
    base: "./",
    vendor: "living-trial/vendor/",
    index: "apex-anatomy-overlay-index.json",
    packDirs: ["anatomy/", "living-trial/models/"],
    cacheName: "apex-anatomy-bp3d-v2",
    samehMap: "sameh-overlay-map.json"
  }, window.APEX_ANATOMY_OVERLAY_CONFIG || {});
  try {
    var cs = document.currentScript;
    if (cs && cs.src && !window.APEX_ANATOMY_OVERLAY_CONFIG) CFG.base = cs.src.replace(/[^/]*$/, "");
  } catch (e) {
  }
  var url = function(p) {
    return new URL(p, new URL(CFG.base, location.href)).href;
  };
  var ar = function() {
    return (document.documentElement.lang || "ar") !== "en";
  };
  var L = function(a, e) {
    return ar() ? a : e;
  };
  var INDEX = null, indexPromise = null, byFj = /* @__PURE__ */ new Map();
  function loadIndex() {
    if (INDEX) return Promise.resolve(INDEX);
    if (indexPromise) return indexPromise;
    indexPromise = (async function() {
      var txt = null;
      try {
        var r = await fetch(url(CFG.index));
        if (r.ok) txt = await r.text();
      } catch (e) {
      }
      if (!txt) {
        try {
          var c = await caches.open(CFG.cacheName);
          var hit = await c.match(CFG.index);
          if (hit) txt = await hit.text();
        } catch (e) {
        }
      }
      if (!txt) throw new Error(L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0641\u0647\u0631\u0633 \u0627\u0644\u0628\u0646\u0649", "Could not load the structure index"));
      var doc = JSON.parse(txt);
      INDEX = doc.items.map(function(it) {
        return { fj: it[0], en: it[1], ar: it[2], side: it[3], sys: it[4], pack: doc.packs[it[5]] };
      });
      byFj = new Map(INDEX.map(function(x) {
        return [x.fj, x];
      }));
      try {
        var c2 = await caches.open(CFG.cacheName);
        await c2.put(CFG.index, new Response(txt));
      } catch (e) {
      }
      return INDEX;
    })();
    indexPromise.catch(function() {
      indexPromise = null;
    });
    return indexPromise;
  }
  function norm(s) {
    return String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[إأآ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").trim();
  }
  function search(q, limit) {
    if (!INDEX) return [];
    q = norm(q);
    if (!q) return INDEX.slice(0, limit || 60);
    var toks = q.split(/\s+/), out = [];
    for (var i = 0; i < INDEX.length; i++) {
      var x = INDEX[i], hay = norm(x.en) + " " + norm(x.ar) + " " + x.fj.toLowerCase();
      var ok = true, score = 0;
      for (var t = 0; t < toks.length; t++) {
        var p = hay.indexOf(toks[t]);
        if (p < 0) {
          ok = false;
          break;
        }
        score += 100 - Math.min(40, p);
      }
      if (ok) out.push({ x, s: score + (norm(x.en).indexOf(q) === 0 ? 50 : 0) });
    }
    out.sort(function(a, b) {
      return b.s - a.s || a.x.en.localeCompare(b.x.en);
    });
    return out.slice(0, limit || 60).map(function(o) {
      return o.x;
    });
  }
  function resolve(q) {
    if (!q) return null;
    if (byFj.has(q)) return byFj.get(q);
    var nq = norm(q);
    var exact = INDEX && INDEX.find(function(x) {
      return norm(x.en) === nq;
    });
    return exact || (search(q, 1)[0] || null);
  }
  var WORD_ALIASES = {
    "shoulder blade": "scapula",
    "collarbone": "clavicle",
    "collar bone": "clavicle",
    "thigh bone": "femur",
    "thighbone": "femur",
    "kneecap": "patella",
    "knee cap": "patella",
    "shin bone": "tibia",
    "shinbone": "tibia",
    "calf bone": "fibula",
    "breastbone": "sternum",
    "breast bone": "sternum",
    "jawbone": "mandible",
    "jaw bone": "mandible",
    "cheekbone": "zygomatic bone",
    "cheek bone": "zygomatic bone",
    "tailbone": "coccyx",
    "heel bone": "calcaneus",
    "upper arm bone": "humerus",
    "hip bone": "hip bone",
    "\u0644\u0648\u062D \u0627\u0644\u0643\u062A\u0641": "scapula",
    "\u0639\u0638\u0645 \u0627\u0644\u0643\u062A\u0641": "scapula",
    "\u0627\u0644\u062A\u0631\u0642\u0648\u0629": "clavicle",
    "\u062A\u0631\u0642\u0648\u0629": "clavicle",
    "\u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630": "femur",
    "\u0639\u0638\u0645\u0629 \u0627\u0644\u0641\u062E\u0630": "femur",
    "\u0639\u0638\u0645 \u0627\u0644\u0639\u0636\u062F": "humerus",
    "\u0627\u0644\u0639\u0636\u062F": "humerus",
    "\u0627\u0644\u0643\u0639\u0628\u0631\u0629": "radius",
    "\u0627\u0644\u0632\u0646\u062F": "ulna",
    "\u0627\u0644\u0631\u0636\u0641\u0629": "patella",
    "\u0635\u0627\u0628\u0648\u0646\u0629 \u0627\u0644\u0631\u0643\u0628\u0629": "patella",
    "\u0639\u0638\u0645 \u0627\u0644\u0633\u0627\u0642": "tibia",
    "\u0627\u0644\u0642\u0635\u0628\u0629": "tibia",
    "\u0627\u0644\u0634\u0638\u064A\u0629": "fibula",
    "\u0639\u0638\u0645 \u0627\u0644\u0648\u0631\u0643": "hip bone",
    "\u0627\u0644\u0642\u0635": "sternum",
    "\u0639\u0638\u0645 \u0627\u0644\u0642\u0635": "sternum",
    "\u0627\u0644\u0641\u0643 \u0627\u0644\u0633\u0641\u0644\u064A": "mandible",
    "\u0627\u0644\u0639\u062C\u0632": "sacrum",
    "\u0627\u0644\u0639\u0635\u0639\u0635": "coccyx",
    "\u0627\u0644\u0639\u0642\u0628": "calcaneus",
    "\u0639\u0638\u0645 \u0627\u0644\u0639\u0642\u0628": "calcaneus",
    "\u0627\u0644\u062C\u0645\u062C\u0645\u0629": "skull"
  };
  var WORD_GENERIC = { head: 1, body: 1, neck: 1, surface: 1, process: 1, part: 1, region: 1, area: 1, system: 1, muscle: 1, bone: 1, artery: 1, vein: 1, nerve: 1, joint: 1, ligament: 1, cartilage: 1, skin: 1, blood: 1, left: 1, right: 1, upper: 1, lower: 1, anterior: 1, posterior: 1, medial: 1, lateral: 1, superior: 1, inferior: 1, internal: 1, external: 1, major: 1, minor: 1, longus: 1, brevis: 1, "\u0631\u0623\u0633": 1, "\u062C\u0633\u0645": 1, "\u0639\u0646\u0642": 1, "\u0633\u0637\u062D": 1, "\u062C\u0632\u0621": 1, "\u0639\u0636\u0644\u0629": 1, "\u0639\u0638\u0645": 1, "\u0639\u0638\u0645\u0629": 1, "\u0634\u0631\u064A\u0627\u0646": 1, "\u0648\u0631\u064A\u062F": 1, "\u0639\u0635\u0628": 1, "\u0645\u0641\u0635\u0644": 1 };
  var wordIndex = null;
  function wordTokens(text) {
    return String(text || "").match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) || [];
  }
  function wordNormToken(tok) {
    var t = norm(tok).replace(/['’]s$/, "").replace(/-/g, " ");
    t = t.split(/\s+/).map(function(w) {
      if (/^ال[\u0600-\u06ff]{3,}$/.test(w)) w = w.slice(2);
      if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + "y";
      else if (/(ses|xes|zes|ches|shes)$/.test(w)) w = w.slice(0, -2);
      else if (/s$/.test(w) && !/ss$/.test(w) && w.length > 3) w = w.slice(0, -1);
      return w;
    }).join(" ");
    return t;
  }
  function phraseKey(text) {
    return wordTokens(text).map(wordNormToken).join(" ").replace(/\s+/g, " ").trim();
  }
  function buildWordIndex() {
    if (wordIndex || !INDEX) return wordIndex;
    wordIndex = /* @__PURE__ */ new Map();
    var add = function(key, val) {
      if (!key) return;
      if (!wordIndex.has(key)) wordIndex.set(key, []);
      wordIndex.get(key).push(val);
    };
    INDEX.forEach(function(x) {
      add(phraseKey(x.en), { item: x });
      add(phraseKey(String(x.ar || "").replace(/\s*[—-]\s*(يمين|يسار)\s*$/, "")), { item: x });
    });
    Object.keys(WORD_ALIASES).forEach(function(alias) {
      var target = phraseKey(WORD_ALIASES[alias]);
      (wordIndex.get(target) || []).forEach(function(v) {
        add(phraseKey(alias), v);
      });
    });
    var seenBone = {};
    INDEX.forEach(function(x) {
      if (!isBone(x)) return;
      var en = String(x.en || "").toLowerCase(), parts = bonePartsFor(x);
      if (!parts || seenBone[en]) return;
      seenBone[en] = 1;
      parts.forEach(function(p) {
        var val = { item: x, part: p[0], boneEn: x.en };
        add(phraseKey(p[0] + " of " + x.en), val);
        add(phraseKey(x.en + " " + p[0]), val);
        if (wordTokens(p[0]).length >= 2) add(phraseKey(p[0]), val);
      });
    });
    return wordIndex;
  }
  function sideFromTokens(tokens) {
    var joined = " " + tokens.map(wordNormToken).join(" ") + " ";
    if (/ (right|يمين|يمني|ايمن) /.test(joined)) return "right";
    if (/ (left|يسار|يسري|ايسر) /.test(joined)) return "left";
    return null;
  }
  function pickWordHit(vals, tokens) {
    if (!vals || !vals.length) return null;
    var side = sideFromTokens(tokens);
    var sorted = vals.slice().sort(function(a, b) {
      var sa = (side && a.item.side === side ? 4 : 0) + (a.part ? 1 : 0) + (a.item.sys === "skeleton" ? 1 : 0);
      var sb = (side && b.item.side === side ? 4 : 0) + (b.part ? 1 : 0) + (b.item.sys === "skeleton" ? 1 : 0);
      return sb - sa;
    });
    return sorted[0];
  }
  function resolveWordContext(tokens, tapIdx) {
    if (!INDEX || !tokens || !tokens.length) return null;
    buildWordIndex();
    var best = null;
    for (var len = Math.min(6, tokens.length); len >= 1; len--) {
      for (var start2 = Math.max(0, tapIdx - len + 1); start2 <= Math.min(tapIdx, tokens.length - len); start2++) {
        var phraseTokens = tokens.slice(start2, start2 + len);
        if (len === 1 && WORD_GENERIC[wordNormToken(phraseTokens[0])]) continue;
        var vals = wordIndex.get(phraseKey(phraseTokens.join(" ")));
        if (!vals) continue;
        var hit = pickWordHit(vals, tokens);
        var score = len * 100 + (hit.part ? 5 : 0) + (hit.item.sys === "skeleton" ? 2 : 0);
        if (!best || score > best.score) best = { item: hit.item, part: hit.part || null, boneEn: hit.boneEn || null, phrase: phraseTokens.join(" "), score };
      }
      if (best) return best;
    }
    return null;
  }
  function resolveWordText(text) {
    var tokens = wordTokens(text);
    if (!tokens.length) return null;
    var best = null;
    for (var i = 0; i < tokens.length; i++) {
      var hit = resolveWordContext(tokens, i);
      if (hit && (!best || hit.score > best.score)) best = hit;
    }
    return best;
  }
  function wordContextAt(x, y) {
    var node = null, off = 0;
    if (document.caretPositionFromPoint) {
      var p = document.caretPositionFromPoint(x, y);
      if (p) {
        node = p.offsetNode;
        off = p.offset;
      }
    } else if (document.caretRangeFromPoint) {
      var r = document.caretRangeFromPoint(x, y);
      if (r) {
        node = r.startContainer;
        off = r.startOffset;
      }
    }
    if (!node || node.nodeType !== 3 || !node.parentElement) return null;
    var container = node.parentElement.closest(".textLayer, .ppt-slide, .ocr-layer");
    if (!container) return null;
    var nodes = [], walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT), n;
    while (n = walker.nextNode()) {
      if (n.textContent && n.textContent.trim()) nodes.push(n);
    }
    var idx = nodes.indexOf(node);
    if (idx < 0) return null;
    var tokens = [], tapIdx = -1;
    for (var i = Math.max(0, idx - 8); i <= Math.min(nodes.length - 1, idx + 8); i++) {
      var toks = wordTokens(nodes[i].textContent);
      if (nodes[i] === node) {
        var before = nodes[i].textContent.slice(0, off);
        tapIdx = tokens.length + Math.max(0, wordTokens(before).length - (/\S$/.test(before) ? 1 : 0));
        if (tapIdx >= tokens.length + toks.length) tapIdx = tokens.length + toks.length - 1;
      }
      tokens.push.apply(tokens, toks);
    }
    if (tapIdx < 0 || !tokens.length) return null;
    return { tokens, tapIdx, word: tokens[tapIdx] };
  }
  function wireWordLink(root) {
    if (!root || root.dataset.axoWord) return;
    root.dataset.axoWord = "1";
    var down = null, suppressClickUntil = 0;
    root.addEventListener("pointerdown", function(e) {
      if (e.isPrimary === false) return;
      down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
    }, true);
    root.addEventListener("pointerup", function(e) {
      if (!down || e.pointerId !== down.id) return;
      var d = down;
      down = null;
      if (Date.now() - d.t > 450 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
      if (e.target && e.target.closest && e.target.closest("button, a, input, select, textarea, .pdf-hlbar, .axo-root")) return;
      var ctx = wordContextAt(e.clientX, e.clientY);
      if (!ctx) return;
      var fire = function() {
        var hit = resolveWordContext(ctx.tokens, ctx.tapIdx);
        if (!hit) return false;
        suppressClickUntil = Date.now() + 600;
        open({ root, wordHit: hit, word: ctx.word, page: (window.APEX_CURSOR || {}).page || null });
        return true;
      };
      if (INDEX) {
        if (fire()) {
          e.preventDefault();
          e.stopPropagation();
        }
      } else loadIndex().then(fire).catch(function() {
      });
    }, true);
    root.addEventListener("click", function(e) {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }
  var BONE_COLORS = [
    [/ilium|iliac/i, "#2e7cd6"],
    [/ischium|ischial/i, "#e4572e"],
    [/pubis|pubic/i, "#e8a100"],
    [/sacrum|sacral/i, "#17a398"],
    [/coccyx|coccygeal/i, "#7c4dbd"],
    [/femur|femoral/i, "#3fa7d6"],
    [/patella/i, "#e63946"],
    [/tibia|tibial/i, "#2a9d8f"],
    [/fibula|fibular|perone/i, "#f4842c"],
    [/talus|talar/i, "#4361ee"],
    [/calcane/i, "#d90429"],
    [/navicular/i, "#00a6a6"],
    [/cuboid/i, "#e8a100"],
    [/medial cuneiform/i, "#8ac926"],
    [/intermediate cuneiform/i, "#2e7d32"],
    [/lateral cuneiform/i, "#5e9b3a"],
    [/cuneiform/i, "#5e9b3a"],
    [/sesamoid/i, "#ff70a6"],
    [/metatars/i, "#ef476f"],
    [/phalan/i, "#118ab2"],
    [/acetabul/i, "#00a6a6"],
    [/hip bone|innominate|pelvic bone/i, "#2e7cd6"],
    [/humerus|humeral/i, "#2e7cd6"],
    [/radius|radial/i, "#e4572e"],
    [/ulna|ulnar/i, "#17a398"],
    [/scapula|scapular/i, "#f4842c"],
    [/clavicle|clavicular/i, "#7c4dbd"],
    [/sternum|sternal/i, "#e63946"],
    [/rib|costal/i, "#3fa7d6"],
    [/vertebr/i, "#2a9d8f"],
    [/skull|cranium|cranial/i, "#e8a100"],
    [/mandible|mandibular/i, "#ef476f"],
    [/maxilla|maxillary/i, "#118ab2"],
    [/carpal|metacarp/i, "#5e9b3a"],
    [/zygomatic/i, "#06d6a0"],
    [/temporal/i, "#8338ec"],
    [/parietal/i, "#fb5607"],
    [/frontal/i, "#e8a100"],
    [/occipital/i, "#3a86ff"],
    [/sphenoid/i, "#ff006e"],
    [/ethmoid/i, "#00b4a2"],
    [/hyoid/i, "#ff70a6"],
    [/tarsal/i, "#4361ee"]
  ];
  var BONE_CYCLE = ["#2e7cd6", "#e4572e", "#17a398", "#e8a100", "#7c4dbd", "#3fa7d6", "#e63946", "#2a9d8f", "#f4842c", "#4361ee", "#ef476f", "#118ab2"];
  function isBone(x) {
    return !!x && (x.sys === "skeleton" || x.sys === "lower-exact" || /skeleton|lower-exact/.test(String(x.pack || "")));
  }
  var REAL_BONE = ["#ead9b8", "#e3d0a9", "#efe0c2", "#dcc49c", "#e7d3ae", "#d8bd92", "#ecdcba", "#e0cba2"];
  function boneColor(x) {
    var name = String(x && x.en || "");
    var hsh = 0, str = name + "|" + (x && x.fj || "");
    for (var j = 0; j < str.length; j++) hsh = hsh * 31 + str.charCodeAt(j) >>> 0;
    return REAL_BONE[hsh % REAL_BONE.length];
  }
  var PART_COLORS = ["#efdfba", "#dcc096", "#c9a876", "#e6cdb0", "#d3ae83", "#b98f5f", "#e9d5a8", "#cbb083", "#a98a64", "#e2c69c", "#c4a87e", "#d8ba8d", "#b3946e"];
  var BONE_PARTS = [
    [/^scapula$/, [["Acromion", 0.82, 0.94, 0.5], ["Coracoid process", 0.78, 0.86, 0.72], ["Glenoid cavity", 0.9, 0.78, 0.5], ["Suprascapular notch", 0.62, 0.95, 0.5], ["Spine of scapula", 0.45, 0.82, 0.18], ["Supraspinous fossa", 0.4, 0.9, 0.3], ["Infraspinous fossa", 0.42, 0.55, 0.2], ["Subscapular fossa", 0.42, 0.55, 0.8], ["Superior border", 0.45, 0.97, 0.5], ["Medial border", 0.08, 0.55, 0.5], ["Lateral border", 0.8, 0.45, 0.5], ["Superior angle", 0.1, 0.95, 0.5], ["Inferior angle", 0.25, 0.05, 0.5]]],
    [/^clavicle$/, [["Sternal end", 0.06, 0.5, 0.5], ["Shaft (medial 2/3)", 0.35, 0.55, 0.5], ["Conoid tubercle", 0.78, 0.35, 0.5], ["Acromial end", 0.95, 0.5, 0.5]]],
    [/^humerus$/, [["Head", 0.35, 0.96, 0.5], ["Greater tubercle", 0.75, 0.94, 0.5], ["Lesser tubercle", 0.3, 0.92, 0.8], ["Anatomical neck", 0.45, 0.9, 0.5], ["Surgical neck", 0.5, 0.84, 0.5], ["Deltoid tuberosity", 0.72, 0.68, 0.5], ["Shaft", 0.5, 0.5, 0.5], ["Medial epicondyle", 0.12, 0.06, 0.5], ["Lateral epicondyle", 0.88, 0.07, 0.5], ["Trochlea", 0.35, 0.03, 0.5], ["Capitulum", 0.68, 0.03, 0.6], ["Olecranon fossa", 0.5, 0.08, 0.15]]],
    [/^radius$/, [["Head", 0.5, 0.97, 0.5], ["Neck", 0.5, 0.93, 0.5], ["Radial tuberosity", 0.35, 0.88, 0.5], ["Shaft", 0.5, 0.5, 0.5], ["Styloid process", 0.85, 0.04, 0.5], ["Ulnar notch", 0.15, 0.05, 0.5]]],
    [/^ulna$/, [["Olecranon", 0.5, 0.97, 0.25], ["Trochlear notch", 0.5, 0.93, 0.55], ["Coronoid process", 0.5, 0.9, 0.75], ["Radial notch", 0.8, 0.89, 0.5], ["Shaft", 0.5, 0.5, 0.5], ["Head", 0.5, 0.04, 0.5], ["Styloid process", 0.25, 0.03, 0.5]]],
    [/^femur$/, [["Head", 0.22, 0.97, 0.5], ["Neck", 0.38, 0.94, 0.5], ["Greater trochanter", 0.82, 0.95, 0.5], ["Lesser trochanter", 0.35, 0.88, 0.3], ["Shaft", 0.5, 0.55, 0.5], ["Linea aspera", 0.5, 0.5, 0.15], ["Medial condyle", 0.25, 0.04, 0.4], ["Lateral condyle", 0.75, 0.04, 0.4], ["Patellar surface", 0.5, 0.06, 0.85], ["Intercondylar fossa", 0.5, 0.05, 0.2]]],
    [/^tibia$/, [["Medial condyle", 0.25, 0.96, 0.5], ["Lateral condyle", 0.75, 0.96, 0.5], ["Intercondylar eminence", 0.5, 0.98, 0.5], ["Tibial tuberosity", 0.5, 0.88, 0.85], ["Shaft", 0.5, 0.5, 0.5], ["Medial malleolus", 0.2, 0.03, 0.5], ["Fibular notch", 0.82, 0.04, 0.5]]],
    [/^fibula$/, [["Head", 0.5, 0.96, 0.5], ["Neck", 0.5, 0.92, 0.5], ["Shaft", 0.5, 0.5, 0.5], ["Lateral malleolus", 0.5, 0.03, 0.5]]],
    [/^patella$/, [["Base", 0.5, 0.92, 0.5], ["Apex", 0.5, 0.08, 0.5], ["Articular surface", 0.5, 0.5, 0.15]]],
    [/^hip bone$/, [["Iliac crest", 0.5, 0.97, 0.5], ["ASIS", 0.88, 0.82, 0.8], ["Iliac fossa", 0.45, 0.82, 0.6], ["Acetabulum", 0.72, 0.45, 0.5], ["Obturator foramen", 0.45, 0.22, 0.5], ["Ischial tuberosity", 0.3, 0.05, 0.3], ["Pubic symphysis surface", 0.9, 0.3, 0.7], ["Greater sciatic notch", 0.15, 0.55, 0.3]]],
    [/sternum/, [["Manubrium", 0.5, 0.9, 0.5], ["Sternal angle", 0.5, 0.74, 0.6], ["Body", 0.5, 0.45, 0.5], ["Xiphoid process", 0.5, 0.06, 0.5]]],
    [/vertebra$/, [["Body", 0.5, 0.5, 0.82], ["Pedicle", 0.3, 0.55, 0.55], ["Transverse process", 0.06, 0.55, 0.35], ["Lamina", 0.5, 0.55, 0.25], ["Spinous process", 0.5, 0.45, 0.05]]],
    [/^atlas$/, [["Anterior arch", 0.5, 0.5, 0.9], ["Lateral mass", 0.1, 0.5, 0.5], ["Posterior arch", 0.5, 0.5, 0.1]]],
    [/^axis$/, [["Dens (odontoid)", 0.5, 0.85, 0.7], ["Body", 0.5, 0.4, 0.8], ["Spinous process", 0.5, 0.45, 0.05]]],
    [/rib$/, [["Head", 0.06, 0.6, 0.5], ["Neck", 0.16, 0.65, 0.5], ["Tubercle", 0.26, 0.62, 0.4], ["Angle", 0.4, 0.55, 0.3], ["Shaft", 0.7, 0.4, 0.5]]],
    [/metacarpal|metatarsal|phalanx/, [["Base", 0.5, 0.92, 0.5], ["Shaft", 0.5, 0.5, 0.5], ["Head", 0.5, 0.08, 0.5]]],
    [/^calcaneus$/, [["Calcaneal tuberosity", 0.15, 0.35, 0.5], ["Sustentaculum tali", 0.55, 0.75, 0.7], ["Anterior process", 0.9, 0.55, 0.5]]],
    [/^talus$/, [["Head", 0.85, 0.5, 0.5], ["Neck", 0.65, 0.6, 0.5], ["Trochlea", 0.4, 0.8, 0.5], ["Posterior process", 0.08, 0.45, 0.5]]],
    [/^sacrum$/, [["Base", 0.5, 0.95, 0.5], ["Ala", 0.1, 0.88, 0.5], ["Sacral promontory", 0.5, 0.97, 0.8], ["Median sacral crest", 0.5, 0.55, 0.15], ["Apex", 0.5, 0.05, 0.5]]],
    [/^mandible$/, [["Condylar process", 0.92, 0.92, 0.3], ["Coronoid process", 0.82, 0.95, 0.6], ["Ramus", 0.88, 0.55, 0.5], ["Angle", 0.85, 0.12, 0.5], ["Body", 0.45, 0.18, 0.6], ["Mental foramen", 0.35, 0.25, 0.85], ["Alveolar part", 0.45, 0.45, 0.6]]]
  ];
  function bonePartsFor(x) {
    var en = String(x && x.en || "").toLowerCase();
    for (var i = 0; i < BONE_PARTS.length; i++) if (BONE_PARTS[i][0].test(en)) return BONE_PARTS[i][1];
    return null;
  }
  function nearestPart(parts, nx, ny, nz) {
    var bi = 0, bd = 1e9;
    for (var i = 0; i < parts.length; i++) {
      var d = Math.pow(nx - parts[i][1], 2) + Math.pow(ny - parts[i][2], 2) + Math.pow(nz - parts[i][3], 2);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    return bi;
  }
  function bonePartNameAt(hit) {
    var mesh = hit && hit.object;
    if (!mesh || !mesh.userData.axoParts || !mesh.geometry || !mesh.geometry.boundingBox) return null;
    var local = mesh.worldToLocal(hit.point.clone());
    var bb = mesh.geometry.boundingBox, size = bb.getSize(new local.constructor());
    var nx = (local.x - bb.min.x) / Math.max(1e-6, size.x);
    var ny = (local.y - bb.min.y) / Math.max(1e-6, size.y);
    var nz = (local.z - bb.min.z) / Math.max(1e-6, size.z);
    var i = nearestPart(mesh.userData.axoParts, nx, ny, nz);
    return {
      label: mesh.userData.axoParts[i][0],
      color: PART_COLORS[i % PART_COLORS.length],
      bone: mesh.userData.axoBoneEn || ""
    };
  }
  function showPartName(pn) {
    els.nameChip.textContent = "";
    var dot = h("span", { style: "display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #1b2430;background:" + pn.color + ";vertical-align:-2px;margin-inline-end:6px" });
    var title = h("b", {});
    title.append(dot);
    title.append(document.createTextNode(pn.label));
    els.nameChip.append(title, h("span", { text: (pn.bone ? pn.bone + " \xB7 " : "") + L("\u062C\u0632\u0621 \u0645\u0634\u062A\u0642 \u0645\u0646 \u062D\u062F\u0648\u062F \u0627\u0644\u0639\u0638\u0645\u0629", "derived region of the bone") }));
    els.nameChip.hidden = false;
    S.nameShown = true;
    els.nameBtn.setAttribute("aria-pressed", "true");
    S.explainPart = pn;
    S.explainFj = null;
    renderExplain();
  }
  function ensureNormals(mesh) {
    try {
      var g = mesh && mesh.geometry;
      if (g && g.attributes && g.attributes.position && !g.attributes.normal) g.computeVertexNormals();
    } catch (e) {
    }
  }
  function paintBone(THREE, mesh, x, partIdx) {
    ensureNormals(mesh);
    var base = new THREE.Color(boneColor(x));
    var shade = [0, 0.09, -0.09, 0.16, -0.16, 0.05, -0.05][partIdx % 7];
    var col = base.clone().offsetHSL(0, 0, shade);
    var parts = bonePartsFor(x);
    if (parts && mesh.geometry && mesh.geometry.attributes.position) {
      try {
        mesh.geometry.computeBoundingBox();
        var bb0 = mesh.geometry.boundingBox, sz = bb0.getSize(new THREE.Vector3());
        var pos = mesh.geometry.attributes.position, carr = new Float32Array(pos.count * 3);
        var cols = parts.map(function(_, i) {
          return new THREE.Color(PART_COLORS[i % PART_COLORS.length]);
        });
        for (var vi = 0; vi < pos.count; vi++) {
          var bi = nearestPart(
            parts,
            (pos.getX(vi) - bb0.min.x) / Math.max(1e-6, sz.x),
            (pos.getY(vi) - bb0.min.y) / Math.max(1e-6, sz.y),
            (pos.getZ(vi) - bb0.min.z) / Math.max(1e-6, sz.z)
          );
          var cc = cols[bi];
          carr[vi * 3] = cc.r * 0.88 + col.r * 0.12;
          carr[vi * 3 + 1] = cc.g * 0.88 + col.g * 0.12;
          carr[vi * 3 + 2] = cc.b * 0.88 + col.b * 0.12;
        }
        mesh.geometry.setAttribute("color", new THREE.BufferAttribute(carr, 3));
        mesh.userData.axoPartColors = true;
        mesh.userData.axoParts = parts;
        mesh.userData.axoBoneEn = x.en || "";
        col = new THREE.Color(16777215);
      } catch (e) {
      }
    }
    mesh.material = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.62,
      metalness: 0,
      flatShading: !(mesh.geometry && mesh.geometry.attributes.normal),
      vertexColors: !!mesh.userData.axoPartColors,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(2760464)
    });
    mesh.userData.boneColor = "#" + col.getHexString();
    try {
      if (!mesh.userData.axoOutline && mesh.geometry) {
        mesh.geometry.computeBoundingBox();
        var bb = mesh.geometry.boundingBox;
        if (bb && isFinite(bb.min.x)) {
          var ctr = bb.getCenter(new THREE.Vector3()), sc = 1.012;
          var hull = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 7035459, side: THREE.BackSide, transparent: true, opacity: 0.5 }));
          hull.scale.setScalar(sc);
          hull.position.copy(ctr).multiplyScalar(1 - sc);
          hull.renderOrder = -1;
          hull.raycast = function() {
          };
          hull.userData.axoOutline = true;
          mesh.add(hull);
          mesh.userData.axoOutline = true;
        }
      }
    } catch (e) {
    }
  }
  var threePromise = null;
  function engineUrls() {
    return [
      url(CFG.vendor + "three.module.js"),
      url(CFG.vendor + "addons/loaders/GLTFLoader.js"),
      url(CFG.vendor + "addons/controls/OrbitControls.js"),
      url(CFG.vendor + "addons/libs/meshopt_decoder.module.js"),
      url(CFG.vendor + "addons/utils/BufferGeometryUtils.js")
    ];
  }
  async function engineMissing() {
    if (!window.caches) return [];
    var missing = [];
    for (var i = 0, urls = engineUrls(); i < urls.length; i++) {
      try {
        if (!await caches.match(urls[i], { ignoreSearch: true })) missing.push(urls[i]);
      } catch (e) {
        missing.push(urls[i]);
      }
    }
    return missing;
  }
  async function packCached(pack) {
    if (!window.caches) return null;
    var file = pack + ".glb";
    try {
      var c = await caches.open(CFG.cacheName);
      return !!(await c.match(file) || await c.match("./anatomy/" + file) || await c.match(url("anatomy/" + file)));
    } catch (e) {
      return null;
    }
  }
  async function packsMissing(packs) {
    var missing = [];
    for (var i = 0; i < packs.length; i++) {
      if (await packCached(packs[i]) === false) missing.push(packs[i]);
    }
    return missing;
  }
  function packMissingError(pack) {
    return new Error(L(
      "\u062D\u0632\u0645\u0629 " + pack + " \u063A\u064A\u0631 \u0645\u0646\u0632\u0644\u0629 \u0628\u0639\u062F \u2014 \u0627\u0641\u062A\u062D \u0628\u0627\u0644\u0646\u062A \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0644\u062A\u0646\u0632\u064A\u0644\u0647\u0627",
      "Pack " + pack + " is not downloaded yet \u2014 open the app once online to download it"
    ));
  }
  function loadThree() {
    if (threePromise) return threePromise;
    threePromise = (async function() {
      var missing = await engineMissing();
      if (missing.length && !navigator.onLine) {
        throw new Error(L(
          "\u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u063A\u064A\u0631 \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u0628\u0639\u062F (" + missing.length + "/5) \u2014 \u0627\u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0627\u0644\u0646\u062A \u0644\u064A\u064F\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0627\u0644\u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u064A\u0634\u062A\u063A\u0644 \u0645\u0646 \u0627\u0644\u0645\u0646\u0632\u0644 \u0628\u062F\u0648\u0646 \u0646\u062A.",
          "Anatomy engine not saved on this device yet (" + missing.length + "/5) \u2014 open the app once online so it is saved, then summoning works offline."
        ));
      }
      if (!document.querySelector('script[type="importmap"][data-axo]') && !document.querySelector('script[type="importmap"]')) {
        var im = document.createElement("script");
        im.type = "importmap";
        im.dataset.axo = "1";
        im.textContent = JSON.stringify({ imports: { three: url(CFG.vendor + "three.module.js"), "three/addons/": url(CFG.vendor + "addons/") } });
        document.head.appendChild(im);
      }
      var mods = await Promise.race([
        (async function() {
          var THREE = await import("three");
          var GL = await import("three/addons/loaders/GLTFLoader.js");
          var OC = await import("three/addons/controls/OrbitControls.js");
          var MD = await import("three/addons/libs/meshopt_decoder.module.js");
          return { THREE, GLTFLoader: GL.GLTFLoader, OrbitControls: OC.OrbitControls, MeshoptDecoder: MD.MeshoptDecoder };
        })(),
        new Promise(function(_, rej) {
          setTimeout(function() {
            rej(new Error(L("\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u062A\u062D\u0645\u064A\u0644 \u0645\u062D\u0631\u0643 \u0627\u0644\u062A\u0634\u0631\u064A\u062D (15 \u062B\u0627\u0646\u064A\u0629) \u2014 \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629.", "Anatomy engine load timed out (15s) \u2014 retry.")));
          }, 15e3);
        })
      ]);
      return mods;
    })();
    threePromise.catch(function() {
      threePromise = null;
    });
    return threePromise;
  }
  async function fetchPack(pack, onProg) {
    var file = pack + ".glb";
    try {
      var c = await caches.open(CFG.cacheName);
      var hit = await c.match(file) || await c.match("./anatomy/" + file) || await c.match(url("anatomy/" + file));
      if (hit) {
        if (onProg) onProg(1);
        return { buf: await hit.arrayBuffer(), from: "cache" };
      }
    } catch (e) {
    }
    var lastErr = null;
    for (var d = 0; d < CFG.packDirs.length; d++) {
      try {
        var r = await fetch(url(CFG.packDirs[d] + file));
        if (!r.ok || /text\/html/.test(r.headers.get("content-type") || "")) continue;
        var total = +r.headers.get("content-length") || 0, buf;
        if (r.body && r.body.getReader) {
          var rd = r.body.getReader(), chunks = [], got = 0;
          for (; ; ) {
            var step = await rd.read();
            if (step.done) break;
            chunks.push(step.value);
            got += step.value.length;
            if (onProg) onProg(total ? got / total : -1);
          }
          var out = new Uint8Array(got), o = 0;
          chunks.forEach(function(ch) {
            out.set(ch, o);
            o += ch.length;
          });
          buf = out.buffer;
        } else buf = await r.arrayBuffer();
        try {
          var c2 = await caches.open(CFG.cacheName);
          await c2.put(file, new Response(buf.slice(0)));
        } catch (e) {
        }
        return { buf, from: CFG.packDirs[d] };
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error(L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u062D\u0632\u0645\u0629 ", "Could not load pack ") + pack);
  }
  function css() {
    if (document.getElementById("axo-css")) return;
    var s = document.createElement("style");
    s.id = "axo-css";
    s.textContent = [
      ".axo-summon{font-weight:800!important}",
      ".axo-root{position:fixed;inset:0;z-index:99995;display:flex;align-items:flex-end;justify-content:flex-end;background:transparent;pointer-events:none}",
      ".axo-root[hidden]{display:none!important}",
      ".axo-sheet{background:transparent;color:var(--text,#111);width:min(56vw,380px);height:min(50dvh,460px);margin:0 8px calc(72px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;overflow:visible;pointer-events:none}.axo-root.axo-picking{align-items:flex-end;justify-content:center;background:rgba(10,8,24,.55);pointer-events:auto}.axo-root.axo-picking .axo-sheet{background:var(--surface,#fff);width:100%;height:94dvh;margin:0;border-radius:20px 20px 0 0;overflow:hidden;box-shadow:0 -12px 44px rgba(0,0,0,.35);pointer-events:auto}",
      "@media(min-width:760px){.axo-root.axo-picking{align-items:center;padding:18px}.axo-root.axo-picking .axo-sheet{max-width:1080px;height:min(92dvh,860px);border-radius:20px}}",
      ".axo-head{display:flex;align-items:center;gap:4px;padding:4px;flex:none;flex-wrap:nowrap;pointer-events:auto;background:color-mix(in srgb,var(--surface,#fff) 94%,transparent);border:1px solid var(--border,#e5e7eb);border-radius:99px;box-shadow:0 6px 20px rgba(0,0,0,.16);align-self:center;max-width:100%;overflow-x:auto;scrollbar-width:none}.axo-head::-webkit-scrollbar{display:none}.axo-head .axo-btn{min-height:40px;min-width:40px;padding:4px 10px;border-radius:99px;border:0;background:transparent;font-size:.85rem;white-space:nowrap}.axo-head.axo-hidden{display:none}.axo-sheet{position:relative}.axo-root.axo-picking .axo-sheet{transform:none!important}.axo-grip{touch-action:none;cursor:grab;font-weight:800}.axo-root:not(.axo-picking) .axo-title{display:none}.axo-root:not(.axo-picking) .axo-head .axo-btn{background:color-mix(in srgb,var(--surface,#fff) 88%,transparent)}",
      ".axo-title{flex:1;min-width:120px;font-weight:800;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".axo-title small{display:block;font-weight:500;font-size:.72rem;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".axo-btn{min-height:44px;min-width:44px;padding:6px 12px;border-radius:12px;border:1px solid var(--border,#e5e7eb);background:var(--surface2,#f3f4f6);color:var(--text,#111);font-size:.9rem;cursor:pointer}",
      '.axo-btn[aria-pressed="true"]{background:var(--accent,#6d28d9);color:#fff;border-color:var(--accent,#6d28d9)}',
      ".axo-btn:focus-visible,.axo-chip:focus-visible,.axo-row:focus-visible{outline:3px solid var(--accent,#6d28d9);outline-offset:2px}",
      ".axo-stage{position:relative;flex:1;min-height:0;background:transparent;pointer-events:none}.axo-stage canvas{pointer-events:auto}",
      ".axo-stage canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}",
      ".axo-stage canvas:active{cursor:grabbing}",
      ".axo-name{position:absolute;top:54px;inset-inline-start:10px;max-width:78%;background:var(--surface,#fff);border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:8px 12px;box-shadow:0 6px 20px rgba(0,0,0,.18);z-index:3}",
      ".axo-name b{direction:ltr;display:block;font-size:1.05rem}.axo-name span{font-size:.75rem;opacity:.75}",
      ".axo-name[hidden]{display:none!important}",
      ".axo-explain{position:absolute;inset:auto 8px 34px 8px;max-height:min(62%,430px);overflow:auto;z-index:6;background:color-mix(in srgb,var(--surface,#fff) 97%,transparent);color:var(--text,#111);border:1px solid var(--border,#e5e7eb);border-radius:16px;padding:12px;box-shadow:0 12px 34px rgba(0,0,0,.24);pointer-events:auto;display:grid;gap:9px;line-height:1.75}",
      ".axo-explain[hidden]{display:none!important}",
      ".axo-explain-head{display:flex;align-items:center;gap:8px}.axo-explain-head b{flex:1;font-size:1rem}.axo-explain h4{margin:2px 0;font-size:1rem;direction:ltr;text-align:start}.axo-explain p{margin:0;font-size:.92rem}.axo-explain .en{direction:ltr;text-align:start;opacity:.86}.axo-explain .meta{font-size:.76rem;opacity:.72;direction:ltr;text-align:start}.axo-explain .parts{display:flex;flex-wrap:wrap;gap:5px;direction:ltr}.axo-explain .parts span{border:1px solid var(--border,#e5e7eb);border-radius:99px;padding:3px 8px;font-size:.78rem;background:var(--surface2,#f3f4f6)}",
      '.axo-explain label{font-weight:800;font-size:.88rem}.axo-note-colors{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.axo-note-colors button{width:34px;height:34px;min-height:34px;border-radius:50%;border:2px solid var(--border,#e5e7eb);cursor:pointer;padding:0}.axo-note-colors button[aria-pressed="true"]{outline:3px solid var(--accent,#6d28d9);outline-offset:2px}.axo-word-dot{display:inline-block;width:13px;height:13px;border-radius:50%;vertical-align:-1px;margin-inline-end:6px;border:1px solid rgba(0,0,0,.25)}.axo-explain textarea{width:100%;box-sizing:border-box;min-height:76px;resize:vertical;border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:10px;background:var(--surface,#fff);color:var(--text,#111);font:inherit;font-size:16px;line-height:1.7}.axo-explain .note-status{font-size:.76rem;opacity:.72}.axo-explain .axo-btn{min-height:40px}',
      ".axo-hint{position:absolute;bottom:10px;inset-inline:0;text-align:center;font-size:.78rem;opacity:.75;pointer-events:none;z-index:2;padding:0 12px}",
      ".axo-load{position:absolute;inset:auto 8px 8px 8px;display:grid;place-items:center;z-index:4;background:color-mix(in srgb,var(--surface,#fff) 88%,transparent);border-radius:12px;padding:8px;pointer-events:auto}",
      ".axo-load[hidden]{display:none!important}",
      ".axo-loadbox{width:min(420px,86%);display:grid;gap:10px;text-align:center}",
      ".axo-bar{height:10px;border-radius:99px;background:var(--surface2,#e5e7eb);overflow:hidden}.axo-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent,#6d28d9),#16a68a);transition:width .2s}",
      ".axo-err{position:absolute;inset:auto 12px 12px 12px;z-index:5;background:#fdf0f0;border:1px solid #e5a3a3;color:#7a1010;border-radius:12px;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
      ".axo-err[hidden]{display:none!important}",
      ".axo-pick{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:10px}",
      ".axo-pick[hidden]{display:none!important}",
      ".axo-search{width:100%;min-height:48px;padding:10px 14px;border:1px solid var(--border,#e5e7eb);border-radius:12px;background:var(--surface,#fff);color:var(--text,#111);font-size:16px;box-sizing:border-box}",
      ".axo-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}.axo-chips::-webkit-scrollbar{display:none}",
      ".axo-chip{flex:none;min-height:40px;padding:6px 12px;border-radius:99px;border:1px solid var(--border,#e5e7eb);background:var(--surface2,#f3f4f6);color:var(--text,#111);cursor:pointer;font-size:.85rem}",
      '.axo-chip[aria-pressed="true"]{background:var(--accent,#6d28d9);color:#fff;border-color:var(--accent,#6d28d9)}',
      ".axo-list{flex:1;min-height:0;overflow:auto;border:1px solid var(--border,#e5e7eb);border-radius:12px}",
      ".axo-row{display:flex;gap:8px;align-items:center;width:100%;text-align:start;padding:10px 12px;border:0;border-bottom:1px solid var(--border,#e5e7eb);background:none;color:var(--text,#111);cursor:pointer;min-height:48px;box-sizing:border-box}",
      ".axo-row:hover{background:var(--surface2,#f3f4f6)}",
      ".axo-row .en{direction:ltr;font-weight:700;display:block}.axo-row .meta{font-size:.72rem;opacity:.7;display:block}",
      ".axo-row .fj{margin-inline-start:auto;font-size:.7rem;opacity:.6;direction:ltr;flex:none}",
      ".axo-foot{flex:none;padding:2px 8px;font-size:.66rem;opacity:.8;display:flex;gap:8px;flex-wrap:wrap;align-items:center;pointer-events:none;text-shadow:0 1px 2px var(--surface,#fff)}",
      ".axo-mini{position:fixed;bottom:calc(14px + env(safe-area-inset-bottom,0px));inset-inline-end:14px;z-index:99994;min-height:52px;padding:10px 16px;border-radius:99px;border:0;background:var(--accent,#6d28d9);color:#fff;font-weight:800;box-shadow:0 10px 28px rgba(40,20,90,.45);cursor:pointer}",
      ".axo-mini[hidden]{display:none!important}",
      ".axo-banner{position:absolute;top:10px;inset-inline:10px;z-index:4;display:grid;gap:6px}",
      ".axo-banner div{border-radius:12px;padding:8px 12px;font-size:.85rem;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.15)}",
      ".axo-banner .proxy{background:#fdf0e0;border:1px solid #e8b26a;color:#7a4a00}",
      ".axo-banner .partial{background:#eef2ff;border:1px solid #b9c4f5;color:#26348a}",
      ".axo-banner .scaffold{background:var(--surface,#fff);border:1px dashed var(--border,#ccc);color:var(--text,#111);font-weight:500;font-size:.75rem}",
      ".axo-banner[hidden]{display:none!important}",
      ".axo-structs{position:absolute;inset:auto 0 0 0;max-height:46%;overflow:auto;background:var(--surface,#fff);border-top:2px solid var(--accent,#6d28d9);border-radius:16px 16px 0 0;z-index:5;padding:8px 10px calc(10px + env(safe-area-inset-bottom,0px))}",
      ".axo-structs[hidden]{display:none!important}",
      ".axo-text{flex:1;min-height:0;overflow:auto;padding:18px;display:grid;gap:10px;align-content:start}",
      ".axo-text[hidden]{display:none!important}",
      ".axo-sameh{border:1px solid var(--border,#e5e7eb);border-radius:12px;padding:10px;display:grid;gap:8px}",
      ".axo-sameh[hidden]{display:none!important}",
      "@media(prefers-reduced-motion:reduce){.axo-bar i{transition:none}}"
    ].join("\n");
    document.head.appendChild(s);
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "text") el.textContent = attrs[k];
      else if (k === "onclick") el.onclick = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c) el.append(c.nodeType ? c : document.createTextNode(c));
    }
    return el;
  }
  var S = {
    open: false,
    minimized: false,
    mode: "pick",
    items: [],
    nameShown: false,
    explainShown: false,
    explainPart: null,
    explainFj: null,
    wordLink: null,
    snapshot: null,
    loadMs: null,
    tris: 0,
    packFrom: null,
    token: 0,
    three: null,
    renderer: null,
    scene: null,
    camera: null,
    controls: null,
    group: null,
    ghost: null,
    raf: 0,
    lastPack: null,
    lastScene: null,
    autoRotate: false,
    sameh: null,
    side: "pair",
    exactFjs: []
  };
  var els = {};
  var QUICK = ["femur", "humerus", "kidney", "spleen", "gastrocnemius", "mitral valve", "sternum", "scapula", "tibia", "liver", "heart", "patella"];
  var dismissedKey = null, autoKey = null;
  function docKey(root) {
    var cur = window.APEX_CURSOR || {};
    var name = cur.id || cur.name || cur.title || root && (root.dataset.docId || root.dataset.title) || location.hash || "doc";
    return String(name).slice(0, 160);
  }
  function pageLinkKey(root) {
    var cur = window.APEX_CURSOR || {};
    var page = cur.page || S.snapshot && S.snapshot.page || null;
    if (!page) return null;
    var kind = root && root.classList.contains("ppt-viewer") ? "pptx" : "pdf";
    return kind + "|" + docKey(root) + "|" + page;
  }
  function pageLinks() {
    try {
      return JSON.parse(localStorage.getItem("apex.axo.pageLinks") || "{}");
    } catch (e) {
      return {};
    }
  }
  function savePageLink(fjs, samehId) {
    try {
      var root = S.snapshot && S.snapshot.root;
      var key = pageLinkKey(root);
      if (!key) return;
      var all = pageLinks();
      all[key] = { fjs, samehId: samehId || null, ts: Date.now() };
      var keys = Object.keys(all);
      if (keys.length > 300) keys.sort(function(a, b) {
        return all[a].ts - all[b].ts;
      }).slice(0, keys.length - 300).forEach(function(k) {
        delete all[k];
      });
      localStorage.setItem("apex.axo.pageLinks", JSON.stringify(all));
    } catch (e) {
    }
  }
  function savedForPage(root) {
    var key = pageLinkKey(root);
    if (!key) return null;
    var hit = pageLinks()[key];
    return hit ? { key, fjs: hit.fjs || [], samehId: hit.samehId || null } : null;
  }
  function recents() {
    try {
      return JSON.parse(localStorage.getItem("apex.axo.recents") || "[]");
    } catch (e) {
      return [];
    }
  }
  function pushRecent(fj) {
    try {
      var r = [fj].concat(recents().filter(function(x) {
        return x !== fj;
      })).slice(0, 8);
      localStorage.setItem("apex.axo.recents", JSON.stringify(r));
    } catch (e) {
    }
  }
  function snapshotReader(root) {
    var scroller = root ? root.querySelector(".pdf-scroll, .ppt-stage") : null;
    var cur = window.APEX_CURSOR || {};
    return {
      root,
      kind: root && root.classList.contains("ppt-viewer") ? "pptx" : "pdf",
      page: cur.page || null,
      total: cur.total || null,
      st: scroller ? scroller.scrollTop : 0,
      sl: scroller ? scroller.scrollLeft : 0,
      toolsHidden: root ? root.classList.contains("tools-hidden") : false,
      focus: document.activeElement
    };
  }
  function restoreReader() {
    var sn = S.snapshot;
    if (!sn || !sn.root || !sn.root.isConnected) return { restored: false };
    var scroller = sn.root.querySelector(".pdf-scroll, .ppt-stage");
    var cur = window.APEX_CURSOR || {};
    if (sn.page && cur.page && cur.page !== sn.page && typeof cur.goto === "function") {
      try {
        cur.goto(sn.page);
      } catch (e) {
      }
    }
    if (scroller) {
      scroller.scrollTop = sn.st;
      scroller.scrollLeft = sn.sl;
    }
    if (sn.focus && sn.focus.isConnected && sn.focus.focus) {
      try {
        sn.focus.focus({ preventScroll: true });
      } catch (e) {
      }
    }
    if (scroller) {
      var userMoved = false;
      var onScroll = function() {
        if (Math.abs(scroller.scrollTop - sn.st) > 24) userMoved = true;
      };
      scroller.addEventListener("scroll", onScroll, { passive: true });
      setTimeout(function() {
        scroller.removeEventListener("scroll", onScroll);
        if (!userMoved && sn.root.isConnected && Math.abs(scroller.scrollTop - sn.st) > 4) scroller.scrollTop = sn.st;
      }, 450);
    }
    return { restored: true, page: sn.page, st: sn.st };
  }
  function setHeadHidden(hidden) {
  }
  var headTimer = 0;
  function armHeadAutoHide() {
  }
  function wakeHead() {
  }
  function applyPos(dx, dy) {
    if (els.sheet) els.sheet.style.transform = "translate(" + dx + "px," + dy + "px)";
  }
  function posByPage() {
    try {
      return JSON.parse(localStorage.getItem("apex.axo.posByPage") || "{}");
    } catch (e) {
      return {};
    }
  }
  function savePosForPage(dx, dy) {
    try {
      var key = pageLinkKey(S.snapshot && S.snapshot.root);
      if (!key) return;
      var all = posByPage();
      all[key] = { dx, dy, ts: Date.now() };
      var keys = Object.keys(all);
      if (keys.length > 300) keys.sort(function(a, b) {
        return all[a].ts - all[b].ts;
      }).slice(0, keys.length - 300).forEach(function(k) {
        delete all[k];
      });
      localStorage.setItem("apex.axo.posByPage", JSON.stringify(all));
    } catch (e) {
    }
  }
  function restorePos() {
    try {
      var key = pageLinkKey(S.snapshot && S.snapshot.root);
      var p = key && posByPage()[key] || JSON.parse(localStorage.getItem("apex.axo.pos") || "null");
      if (p && isFinite(p.dx) && isFinite(p.dy)) applyPos(p.dx, p.dy);
      if (sessionStorage.getItem("apex.axo.headHidden") === "1") setHeadHidden(true);
    } catch (e) {
    }
  }
  function curPos() {
    var m = /translate\((-?[\d.]+)px,(-?[\d.]+)px\)/.exec(els.sheet && els.sheet.style.transform || "");
    return { dx: m ? +m[1] : 0, dy: m ? +m[2] : 0 };
  }
  function moveSheetTo(dx, dy) {
    if (!els.sheet) return { dx, dy };
    var cur = curPos(), r = els.sheet.getBoundingClientRect();
    var baseL = r.left - cur.dx, baseT = r.top - cur.dy;
    dx = Math.max(70 - (baseL + r.width), Math.min(window.innerWidth - 70 - baseL, dx));
    dy = Math.max(70 - (baseT + r.height), Math.min(window.innerHeight - 70 - baseT, dy));
    applyPos(dx, dy);
    return { dx, dy };
  }
  function saveSheetPos(p) {
    try {
      localStorage.setItem("apex.axo.pos", JSON.stringify(p));
    } catch (e) {
    }
    savePosForPage(p.dx, p.dy);
  }
  function wireDrag() {
    var start2 = null;
    els.gripBtn.addEventListener("pointerdown", function(e) {
      var cur = curPos();
      start2 = { x: e.clientX, y: e.clientY, dx: cur.dx, dy: cur.dy };
      try {
        els.gripBtn.setPointerCapture(e.pointerId);
      } catch (err) {
      }
      e.preventDefault();
    });
    els.gripBtn.addEventListener("pointermove", function(e) {
      if (!start2) return;
      start2.cur = moveSheetTo(start2.dx + e.clientX - start2.x, start2.dy + e.clientY - start2.y);
    });
    var end = function() {
      if (start2 && start2.cur) saveSheetPos(start2.cur);
      start2 = null;
    };
    els.gripBtn.addEventListener("pointerup", end);
    els.gripBtn.addEventListener("pointercancel", end);
    els.gripBtn.addEventListener("lostpointercapture", end);
  }
  function wireBoneMove(canvas) {
    var ptrs = /* @__PURE__ */ new Map(), mode = null, start2 = null, lpTimer = 0;
    canvas.addEventListener("pointerdown", function(e) {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) {
        var cur = curPos();
        start2 = { x: e.clientX, y: e.clientY, dx: cur.dx, dy: cur.dy, cur: null };
        clearTimeout(lpTimer);
        lpTimer = setTimeout(function() {
          if (ptrs.size === 1 && start2 && Math.hypot(start2.x - e.clientX, start2.y - e.clientY) < 12) {
            mode = "move";
            if (S.controls) S.controls.enabled = false;
            if (navigator.vibrate) try {
              navigator.vibrate(18);
            } catch (err) {
            }
          }
        }, 420);
      } else if (ptrs.size === 2) {
        clearTimeout(lpTimer);
        var pts = [...ptrs.values()], cur2 = curPos();
        start2 = {
          x: (pts[0].x + pts[1].x) / 2,
          y: (pts[0].y + pts[1].y) / 2,
          d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
          dx: cur2.dx,
          dy: cur2.dy,
          cur: null
        };
        mode = "maybe-move";
      }
    });
    canvas.addEventListener("pointermove", function(e) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === "move" && start2 && ptrs.size === 1) {
        start2.cur = moveSheetTo(start2.dx + e.clientX - start2.x, start2.dy + e.clientY - start2.y);
      } else if (mode === "maybe-move" && start2 && ptrs.size === 2) {
        var pts = [...ptrs.values()];
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        if (Math.abs(d - start2.d) > 26) {
          mode = "pinch";
          if (S.controls) S.controls.enabled = true;
        } else if (Math.hypot(mx - start2.x, my - start2.y) > 6) {
          mode = "move2";
          if (S.controls) S.controls.enabled = false;
        }
      } else if (mode === "move2" && start2 && ptrs.size === 2) {
        var p2 = [...ptrs.values()];
        start2.cur = moveSheetTo(
          start2.dx + (p2[0].x + p2[1].x) / 2 - start2.x,
          start2.dy + (p2[0].y + p2[1].y) / 2 - start2.y
        );
      }
    });
    var end = function(e) {
      ptrs.delete(e.pointerId);
      clearTimeout(lpTimer);
      if (!ptrs.size) {
        if (start2 && start2.cur) saveSheetPos(start2.cur);
        mode = null;
        start2 = null;
        if (S.controls) S.controls.enabled = true;
      }
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }
  function buildShell() {
    if (els.root) return;
    css();
    els.title = h("div", { class: "axo-title" });
    els.sub = h("small");
    els.title.append(els.sub);
    els.pickBtn = h("button", { class: "axo-btn", type: "button", text: L("\u0628\u0646\u064A\u0629 \u0623\u062E\u0631\u0649", "Another"), onclick: function() {
      showPicker();
    } });
    els.nameBtn = h("button", { class: "axo-btn", type: "button", "aria-pressed": "false", text: L("\u0627\u0644\u0627\u0633\u0645", "Name"), onclick: function() {
      setNameShown(!S.nameShown);
    } });
    els.explainBtn = h("button", { class: "axo-btn", type: "button", "aria-pressed": "false", text: L("\u0634\u0631\u062D", "Explain"), onclick: function() {
      setExplainShown(!S.explainShown);
    } });
    els.ghostBtn = h("button", { class: "axo-btn", type: "button", "aria-pressed": "false", text: L("\u0627\u0644\u0633\u064A\u0627\u0642", "Context"), onclick: function() {
      toggleGhost();
    } });
    els.sideBtn = h("button", { class: "axo-btn", type: "button", hidden: "", text: L("\u0627\u0644\u062C\u0647\u0629: \u0632\u0648\u062C", "Side: pair"), onclick: function() {
      cycleSide();
    } });
    els.structsBtn = h("button", { class: "axo-btn", type: "button", hidden: "", text: L("\u0627\u0644\u0628\u0646\u0649", "Structures"), onclick: function() {
      els.structs.hidden = !els.structs.hidden;
    } });
    els.closeBtn = h("button", { class: "axo-btn", type: "button", "aria-label": L("\u0625\u063A\u0644\u0627\u0642 \u0648\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0642\u0631\u0627\u0621\u0629", "Close and return to reading"), text: "\u2715", onclick: function() {
      close();
    } });
    els.gripBtn = h("button", { class: "axo-btn axo-grip", type: "button", "aria-label": L("\u0627\u0633\u062D\u0628 \u0644\u062A\u062D\u0631\u064A\u0643 \u0627\u0644\u0639\u0636\u0648", "Drag to move the structure"), title: L("\u0627\u0633\u062D\u0628 \u0644\u062A\u062D\u0631\u064A\u0643 \u0627\u0644\u0639\u0636\u0648", "Drag to move"), text: L("\u2725 \u062A\u062D\u0631\u064A\u0643", "\u2725 Move") });
    els.head = h("div", { class: "axo-head" }, els.gripBtn, els.pickBtn, els.nameBtn, els.explainBtn, els.ghostBtn, els.sideBtn, els.structsBtn, els.closeBtn);
    var head = els.head;
    els.nameChip = h("div", { class: "axo-name", hidden: "" });
    els.hint = h("div", { class: "axo-hint", text: L("\u0627\u0633\u062D\u0628 \u0627\u0644\u0639\u0638\u0645\u0629: \u062A\u062F\u0648\u064A\u0631 \xB7 \u0642\u0631\u0635: \u062A\u0643\u0628\u064A\u0631 \xB7 \u2725 \u062A\u062D\u0631\u064A\u0643: \u0646\u0642\u0644\u0647\u0627 \xB7 \u0627\u0636\u063A\u0637 \u062C\u0632\u0621\u064B\u0627: \u0627\u0633\u0645\u0647", "Drag bone: rotate \xB7 pinch: zoom \xB7 \u2725 move grip: move it \xB7 tap a part: its name") });
    els.loadBar = h("i");
    els.loadTxt = h("div", { text: L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026") });
    els.load = h("div", { class: "axo-load", hidden: "" }, h("div", { class: "axo-loadbox" }, els.loadTxt, h("div", { class: "axo-bar" }, els.loadBar)));
    els.err = h("div", { class: "axo-err", hidden: "", role: "alert" });
    els.banner = h("div", { class: "axo-banner", hidden: "" });
    els.structs = h("div", { class: "axo-structs", hidden: "" });
    els.explain = h("section", { class: "axo-explain", hidden: "", "aria-label": L("\u0634\u0631\u062D \u0648\u0646\u0635 \u0627\u0644\u0645\u062C\u0633\u0645", "Model explanation and text") });
    els.stage = h("div", { class: "axo-stage" }, els.banner, els.nameChip, els.explain, els.hint, els.load, els.err, els.structs);
    els.search = h("input", { class: "axo-search", type: "search", placeholder: L("\u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0623\u0648 \u0627\u0644\u0639\u0631\u0628\u064A\u0629\u2026 femur / \u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630", "Search in English or Arabic\u2026 femur"), "aria-label": L("\u0628\u062D\u062B \u0639\u0646 \u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629", "Search anatomical structures") });
    els.chips = h("div", { class: "axo-chips" });
    els.list = h("div", { class: "axo-list", role: "listbox", "aria-label": L("\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0628\u0646\u0649", "Structure list") });
    els.count = h("div", { style: "font-size:.78rem;opacity:.75" });
    els.samehBox = h("div", { class: "axo-sameh", hidden: "" });
    els.pick = h("div", { class: "axo-pick", hidden: "" }, els.samehBox, els.search, els.chips, els.count, els.list);
    els.text = h("div", { class: "axo-text", hidden: "" });
    els.foot = h("div", { class: "axo-foot", text: "BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0" });
    var sheet = h("div", { class: "axo-sheet", role: "dialog", "aria-modal": "true", "aria-label": L("\u0639\u0627\u0631\u0636 \u0627\u0644\u062A\u0634\u0631\u064A\u062D", "Anatomy viewer") }, head, els.pick, els.text, els.stage, els.foot);
    els.sheet = sheet;
    restorePos();
    wireDrag();
    els.root = h("div", { class: "axo-root", hidden: "" }, sheet);
    els.mini = h("button", { class: "axo-mini", type: "button", hidden: "", text: L("\u{1F9B4} \u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u0644\u0639\u0636\u0648", "\u{1F9B4} Back to structure"), onclick: function() {
      restore();
    } });
    els.sheet.addEventListener("pointerdown", function() {
      wakeHead();
    }, { passive: true });
    document.body.append(els.root, els.mini);
    els.search.addEventListener("input", function() {
      renderList(els.search.value);
    });
    els.root.addEventListener("keydown", function(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      } else if (S.mode === "view" && e.key === "ArrowLeft") rotateBy(-15);
      else if (S.mode === "view" && e.key === "ArrowRight") rotateBy(15);
      else if (S.mode === "view" && (e.key === "+" || e.key === "=")) zoomBy(1.2);
      else if (S.mode === "view" && e.key === "-") zoomBy(0.85);
    });
  }
  function setTitle(main, sub) {
    els.title.childNodes[0] && els.title.childNodes[0].remove();
    els.title.prepend(document.createTextNode(main));
    els.sub.textContent = sub || "";
  }
  var SYS_LABELS = { skeleton: ["\u0627\u0644\u0647\u064A\u0643\u0644 \u0627\u0644\u0639\u0638\u0645\u064A", "Skeleton"], muscles: ["\u0627\u0644\u0639\u0636\u0644\u0627\u062A", "Muscles"], joints: ["\u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u0648\u0627\u0644\u0623\u0631\u0628\u0637\u0629", "Joints & ligaments"], cardiovascular: ["\u0627\u0644\u0642\u0644\u0628 \u0648\u0627\u0644\u0623\u0648\u0639\u064A\u0629", "Heart & vessels"], nervous: ["\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0639\u0635\u0628\u064A", "Nervous system"], digestive: ["\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0647\u0636\u0645\u064A", "Digestive system"], respiratory: ["\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u062A\u0646\u0641\u0633\u064A", "Respiratory system"], urinary: ["\u0627\u0644\u0628\u0648\u0644\u064A \u0648\u0627\u0644\u062A\u0646\u0627\u0633\u0644\u064A", "Urinary & genital"], lymphatic: ["\u0627\u0644\u062C\u0647\u0627\u0632 \u0627\u0644\u0644\u0645\u0641\u064A", "Lymphatic system"], sensory: ["\u0627\u0644\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u062D\u0633\u064A\u0629", "Sensory organs"], endocrine: ["\u0627\u0644\u063A\u062F\u062F \u0627\u0644\u0635\u0645\u0627\u0621", "Endocrine"], skin: ["\u0627\u0644\u062C\u0644\u062F \u0648\u0627\u0644\u0623\u0646\u0633\u062C\u0629 \u0627\u0644\u062E\u0627\u0631\u062C\u064A\u0629", "Skin & external tissues"], "lower-exact": ["\u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u062F\u0642\u064A\u0642", "Lower limb exact"] };
  function systemLabel(sys) {
    var x = SYS_LABELS[sys];
    return x ? L(x[0], x[1]) : sys || "";
  }
  function explainItems() {
    if (S.explainFj) {
      var hit = S.items.filter(function(x) {
        return x.fj === S.explainFj;
      });
      if (hit.length) return hit;
    }
    return S.items || [];
  }
  function explainNoteKey() {
    var ids = explainItems().map(function(x) {
      return x.fj;
    }).join("+") || "model";
    return "apex.axo.note." + ids + (S.explainPart ? "." + S.explainPart.label : "");
  }
  function savedExplainNote() {
    try {
      return localStorage.getItem(explainNoteKey()) || "";
    } catch (e) {
      return "";
    }
  }
  function explanationText() {
    var lines = [L("\u0634\u0631\u062D \u0648\u0646\u0635 \u0627\u0644\u0645\u062C\u0633\u0645", "Model explanation and text")];
    if (S.wordLink) lines.push(L("\u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0636\u063A\u0648\u0637\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0644\u0641: \xAB", "Tapped word in the document: \u201C") + S.wordLink.word + "\xBB" + (S.wordLink.phrase && S.wordLink.phrase !== S.wordLink.word ? " \xB7 " + S.wordLink.phrase : "") + (S.wordLink.page ? L(" \xB7 \u0635\u0641\u062D\u0629/\u0634\u0631\u064A\u062D\u0629 ", " \xB7 page/slide ") + S.wordLink.page : "") + (S.wordLink.color ? L(" \xB7 \u0644\u0648\u0646 \u0627\u0644\u062A\u0638\u0644\u064A\u0644 ", " \xB7 highlight colour ") + S.wordLink.color : ""));
    if (S.explainPart) lines.push(
      "",
      S.explainPart.label + (S.explainPart.bone ? " \u2014 " + S.explainPart.bone : ""),
      L("\u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0645\u0636\u063A\u0648\u0637 \u0645\u0646 \u0627\u0644\u0639\u0638\u0645\u0629\u061B \u0627\u0633\u0645\u0647 \u0648\u062D\u062F\u0647 \u0638\u0627\u0647\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u062C\u0633\u0645\u060C \u0648\u0628\u0627\u0642\u064A \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0645\u0644\u0648\u0646\u0629 \u0628\u062F\u0631\u062C\u0627\u062A \u0639\u0638\u0645\u064A\u0629 \u062D\u0642\u064A\u0642\u064A\u0629. \u062D\u062F\u0648\u062F \u0627\u0644\u062C\u0632\u0621 \u0645\u0634\u062A\u0642\u0629 \u0645\u0646 \u062D\u062F\u0648\u062F \u0627\u0644\u0639\u0638\u0645\u0629.", "The pressed region of the bone; only its name is shown on the model, and the other regions use real-bone shades. Region boundaries are derived from the bone bounds.")
    );
    explainItems().forEach(function(x) {
      var sys = systemLabel(x.sys), parts = isBone(x) ? bonePartsFor(x) : null;
      lines.push("", x.en + (x.ar ? " \u2014 " + x.ar : "") + (x.side ? " \u2014 " + x.side : ""));
      lines.push(L("\u0647\u0630\u0627 \u0647\u0648 ", "This is the ") + (x.ar || x.en) + (x.ar && x.en ? " (" + x.en + ")" : "") + (sys ? L("\u060C \u0636\u0645\u0646 ", ", in the ") + sys : "") + (x.side ? L("\u060C \u0627\u0644\u062C\u0647\u0629: ", ", side: ") + x.side : "") + ".");
      lines.push(x.en + (x.side ? " (" + x.side + ")" : "") + (sys ? " \u2014 " + sys + "." : "."));
      if (parts && parts.length) lines.push(
        L("\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0639\u0638\u0645\u0629 \u0627\u0644\u0645\u0633\u0645\u0627\u0629: ", "Named bone parts: ") + parts.map(function(p) {
          return p[0];
        }).join(" \xB7 ") + ".",
        L("\u0627\u0636\u063A\u0637 \u0623\u064A \u062C\u0632\u0621 \u0645\u0644\u0648\u0646 \u0639\u0644\u0649 \u0627\u0644\u0645\u062C\u0633\u0645 \u0644\u064A\u0638\u0647\u0631 \u0627\u0633\u0645 \u0630\u0644\u0643 \u0627\u0644\u062C\u0632\u0621 \u0648\u062D\u062F\u0647. \u062D\u062F\u0648\u062F \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0645\u0634\u062A\u0642\u0629 \u0645\u0646 \u062D\u062F\u0648\u062F \u0627\u0644\u0639\u0638\u0645\u0629\u060C \u0644\u0627 \u0647\u0646\u062F\u0633\u0629 \u0645\u062E\u062A\u0631\u0639\u0629.", "Tap any coloured region on the model to show only that part name. Part boundaries are derived from the bone bounds, not invented geometry.")
      );
      lines.push(x.fj + " \xB7 " + x.pack + (x.sys ? " \xB7 " + x.sys : ""));
    });
    lines.push("", L("\u0627\u0644\u0645\u0635\u062F\u0631: BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0. \u0627\u0644\u0634\u0631\u062D \u0645\u0648\u0636\u0639\u064A \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u060C \u0648\u0644\u064A\u0633 \u0627\u062F\u0639\u0627\u0621 \u0648\u0638\u064A\u0641\u0629 \u0623\u0648 \u0627\u0639\u062A\u0645\u0627\u062F\u064B\u0627 \u0637\u0628\u064A\u064B\u0627.", "Source: BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0. Positional explanation from model data, not a function claim or medical approval."));
    var note = savedExplainNote();
    if (note) lines.push("", L("\u0646\u0635\u064A:", "My text:"), note);
    return lines.join("\n");
  }
  function renderExplain() {
    if (!els.explain || !els.explainBtn) return;
    els.explainBtn.setAttribute("aria-pressed", String(!!S.explainShown));
    els.explain.hidden = !S.explainShown || !S.items.length;
    if (els.explain.hidden) return;
    els.explain.textContent = "";
    var closeBtn = h("button", { class: "axo-btn", type: "button", "aria-label": L("\u0625\u063A\u0644\u0627\u0642 \u0627\u0644\u0634\u0631\u062D", "Close explanation"), text: "\u2715", onclick: function() {
      setExplainShown(false);
    } });
    els.explain.append(h("div", { class: "axo-explain-head" }, h("b", { text: L("\u0634\u0631\u062D \u0648\u0646\u0635 \u0627\u0644\u0645\u062C\u0633\u0645", "Model explanation and text") }), closeBtn));
    if (S.wordLink) {
      var wp = h("p", {});
      if (S.wordLink.color) wp.append(h("span", { class: "axo-word-dot", style: "background:" + S.wordLink.color }));
      wp.append(document.createTextNode(L("\u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0638\u0644\u0644\u0629/\u0627\u0644\u0645\u0636\u063A\u0648\u0637\u0629 \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u0644\u0641: \xAB", "Highlighted/tapped word in the document: \u201C") + S.wordLink.word + "\xBB" + (S.wordLink.phrase && S.wordLink.phrase !== S.wordLink.word ? " \xB7 " + S.wordLink.phrase : "") + (S.wordLink.page ? L(" \xB7 \u0635\u0641\u062D\u0629/\u0634\u0631\u064A\u062D\u0629 ", " \xB7 page/slide ") + S.wordLink.page : "")));
      els.explain.append(wp);
      if (S.wordLink.color) els.explain.style.borderTop = "5px solid " + S.wordLink.color;
    }
    if (S.explainPart) {
      els.explain.append(
        h("h4", { text: S.explainPart.label + (S.explainPart.bone ? " \u2014 " + S.explainPart.bone : "") }),
        h("p", { text: L("\u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0645\u0636\u063A\u0648\u0637 \u0645\u0646 \u0627\u0644\u0639\u0638\u0645\u0629\u061B \u0627\u0633\u0645\u0647 \u0648\u062D\u062F\u0647 \u0638\u0627\u0647\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u062C\u0633\u0645\u060C \u0648\u0628\u0627\u0642\u064A \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0645\u0644\u0648\u0646\u0629 \u0628\u062F\u0631\u062C\u0627\u062A \u0639\u0638\u0645\u064A\u0629 \u062D\u0642\u064A\u0642\u064A\u0629. \u062D\u062F\u0648\u062F \u0627\u0644\u062C\u0632\u0621 \u0645\u0634\u062A\u0642\u0629 \u0645\u0646 \u062D\u062F\u0648\u062F \u0627\u0644\u0639\u0638\u0645\u0629.", "The pressed region of the bone; only its name is shown on the model, and the other regions use real-bone shades. Region boundaries are derived from the bone bounds.") })
      );
    }
    explainItems().forEach(function(x) {
      var sys = systemLabel(x.sys), parts = isBone(x) ? bonePartsFor(x) : null;
      els.explain.append(h("h4", { text: x.en + (x.ar ? " \u2014 " + x.ar : "") + (x.side ? " \u2014 " + x.side : "") }));
      els.explain.append(h("p", { text: L("\u0647\u0630\u0627 \u0647\u0648 ", "This is the ") + (x.ar || x.en) + (x.ar && x.en ? " (" + x.en + ")" : "") + (sys ? L("\u060C \u0636\u0645\u0646 ", ", in the ") + sys : "") + (x.side ? L("\u060C \u0627\u0644\u062C\u0647\u0629: ", ", side: ") + x.side : "") + "." }));
      els.explain.append(h("p", { class: "en", text: x.en + (x.side ? " (" + x.side + ")" : "") + (sys ? " \u2014 " + sys + "." : ".") }));
      if (parts && parts.length) {
        var row = h("div", { class: "parts", "aria-label": L("\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0639\u0638\u0645\u0629 \u0627\u0644\u0645\u0633\u0645\u0627\u0629", "Named bone parts") });
        parts.forEach(function(p) {
          row.append(h("span", { text: p[0] }));
        });
        els.explain.append(
          h("p", { text: L("\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0639\u0638\u0645\u0629 \u0627\u0644\u0645\u0633\u0645\u0627\u0629 \u2014 \u0627\u0636\u063A\u0637 \u0623\u064A \u062C\u0632\u0621 \u0645\u0644\u0648\u0646 \u0639\u0644\u0649 \u0627\u0644\u0645\u062C\u0633\u0645 \u0644\u064A\u0638\u0647\u0631 \u0627\u0633\u0645 \u0630\u0644\u0643 \u0627\u0644\u062C\u0632\u0621 \u0648\u062D\u062F\u0647:", "Named bone parts \u2014 tap any coloured region on the model to show only that part name:") }),
          row,
          h("p", { text: L("\u062D\u062F\u0648\u062F \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0645\u0634\u062A\u0642\u0629 \u0645\u0646 \u062D\u062F\u0648\u062F \u0627\u0644\u0639\u0638\u0645\u0629\u060C \u0644\u0627 \u0647\u0646\u062F\u0633\u0629 \u0645\u062E\u062A\u0631\u0639\u0629.", "Part boundaries are derived from the bone bounds, not invented geometry.") })
        );
      }
      els.explain.append(h("div", { class: "meta", text: x.fj + " \xB7 " + x.pack + (x.sys ? " \xB7 " + x.sys : "") }));
    });
    els.explain.append(h("p", { text: L("\u0627\u0644\u0645\u0635\u062F\u0631: BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0. \u0627\u0644\u0634\u0631\u062D \u0645\u0648\u0636\u0639\u064A \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u060C \u0648\u0644\u064A\u0633 \u0627\u062F\u0639\u0627\u0621 \u0648\u0638\u064A\u0641\u0629 \u0623\u0648 \u0627\u0639\u062A\u0645\u0627\u062F\u064B\u0627 \u0637\u0628\u064A\u064B\u0627.", "Source: BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0. Positional explanation from model data, not a function claim or medical approval.") }));
    var noteId = "axo-model-note";
    var note = h("textarea", { id: noteId, dir: "auto", rows: "3", placeholder: L("\u0627\u0643\u062A\u0628 \u0646\u0635\u0643 \u0623\u0648 \u0645\u0644\u0627\u062D\u0638\u062A\u0643 \u0639\u0646 \u0647\u0630\u0627 \u0627\u0644\u0645\u062C\u0633\u0645 \u0647\u0646\u0627\u2026", "Write your text or note about this model here\u2026"), "aria-label": L("\u0646\u0635\u064A \u0639\u0646 \u0627\u0644\u0645\u062C\u0633\u0645", "My text about the model") });
    note.value = savedExplainNote();
    var status = h("div", { class: "note-status", role: "status", text: note.value ? L("\u0646\u0635\u0643 \u0645\u062D\u0641\u0648\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u062C\u0633\u0645.", "Your text is saved on this device for this model.") : L("\u064A\u064F\u062D\u0641\u0638 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0623\u062B\u0646\u0627\u0621 \u0627\u0644\u0643\u062A\u0627\u0628\u0629.", "Saved automatically on this device as you write.") });
    note.addEventListener("input", function() {
      try {
        if (note.value) localStorage.setItem(explainNoteKey(), note.value);
        else localStorage.removeItem(explainNoteKey());
        status.textContent = L("\u0627\u062A\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u2713", "Saved on this device \u2713");
      } catch (e) {
        status.textContent = L("\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062D\u0641\u0638 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632.", "Could not save on this device.");
      }
    });
    var copyBtn = h("button", { class: "axo-btn", type: "button", text: L("\u0646\u0633\u062E \u0627\u0644\u0634\u0631\u062D \u0648\u0627\u0644\u0646\u0635", "Copy explanation and text"), onclick: function() {
      var txt = explanationText();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function() {
        status.textContent = L("\u0627\u062A\u0646\u0633\u062E \u0627\u0644\u0634\u0631\u062D \u0648\u0627\u0644\u0646\u0635 \u2713", "Explanation and text copied \u2713");
      }, function() {
        note.focus();
        note.select();
      });
      else {
        note.focus();
        note.select();
      }
    } });
    var NOTE_COLORS = ["#111827", "#6d28d9", "#0f766e", "#b45309", "#be123c", "#1d4ed8"];
    var colorKey = explainNoteKey() + ".color", savedColor = "";
    try {
      savedColor = localStorage.getItem(colorKey) || S.wordLink && S.wordLink.color || "";
    } catch (e) {
    }
    var colorRow = h("div", { class: "axo-note-colors", role: "group", "aria-label": L("\u0644\u0648\u0646 \u0627\u0644\u0643\u062A\u0627\u0628\u0629", "Writing colour") });
    colorRow.append(h("span", { text: L("\u0644\u0648\u0646 \u0627\u0644\u0643\u062A\u0627\u0628\u0629:", "Writing colour:") }));
    var paintNote = function(c) {
      note.style.color = c || "";
      note.style.borderColor = c || "";
      colorRow.querySelectorAll("button").forEach(function(b) {
        b.setAttribute("aria-pressed", String(b.dataset.color === c));
      });
    };
    NOTE_COLORS.forEach(function(c) {
      var b = h("button", { type: "button", "data-color": c, "aria-label": L("\u0644\u0648\u0646 \u0643\u062A\u0627\u0628\u0629 ", "Writing colour ") + c, "aria-pressed": "false", style: "background:" + c, onclick: function() {
        try {
          localStorage.setItem(colorKey, c);
        } catch (e) {
        }
        paintNote(c);
        status.textContent = L("\u0627\u062A\u062D\u0641\u0638 \u0644\u0648\u0646 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u2713", "Writing colour saved on this device \u2713");
      } });
      colorRow.append(b);
    });
    els.explain.append(h("label", { for: noteId, text: L("\u0646\u0635\u064A \u0644\u0644\u0645\u062C\u0633\u0645", "My text for the model") }), colorRow, note, status, copyBtn);
    paintNote(savedColor);
  }
  function explainOff() {
    try {
      return !!JSON.parse(localStorage.getItem("apex.v5238.layout") || "{}").explainOff;
    } catch (e) {
      return false;
    }
  }
  function setExplainOff(v) {
    try {
      var p = JSON.parse(localStorage.getItem("apex.v5238.layout") || "{}");
      p.explainOff = !!v;
      localStorage.setItem("apex.v5238.layout", JSON.stringify(p));
    } catch (e) {
    }
  }
  function setExplainShown(v) {
    setExplainOff(!v);
    S.explainShown = !!v;
    renderExplain();
  }
  function setNameShown(v) {
    S.nameShown = !!v;
    els.nameBtn.setAttribute("aria-pressed", String(S.nameShown));
    if (S.nameShown && S.items.length) {
      els.nameChip.textContent = "";
      S.items.forEach(function(x) {
        var dot = isBone(x) ? h("span", { style: "display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid #1b2430;background:" + boneColor(x) + ";vertical-align:-2px;margin-inline-end:6px" }) : null;
        var title = h("b", {});
        if (dot) title.append(dot);
        title.append(document.createTextNode(x.en + (x.side ? " \u2014 " + x.side : "")));
        els.nameChip.append(title, h("span", { text: x.fj + " \xB7 " + x.pack }));
      });
      els.nameChip.hidden = false;
    } else els.nameChip.hidden = true;
    if (S.nameShown) {
      S.explainPart = null;
      S.explainFj = null;
    }
    renderExplain();
  }
  function showError(msg, retryFn) {
    if (/Failed to fetch|dynamically imported|NetworkError|Load failed/i.test(String(msg))) {
      msg = L(
        "\u062A\u0639\u0630\u0651\u0631 \u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u0627\u0644\u0639\u0636\u0648 \u0645\u0646 \u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u062C\u0647\u0627\u0632 \u2014 \u0627\u0641\u062A\u062D \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0627\u0644\u0646\u062A \u0644\u064A\u064F\u062D\u0641\u0638 \u0627\u0644\u0645\u062D\u0631\u0643\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u064A\u0634\u062A\u063A\u0644 \u0628\u062F\u0648\u0646 \u0646\u062A.",
        "Could not summon from the on-device library \u2014 open the app once online to save the engine, then it works offline."
      );
    }
    els.err.textContent = "";
    els.err.append(h("span", { text: msg }));
    if (retryFn) els.err.append(h("button", { class: "axo-btn", type: "button", text: L("\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629", "Retry"), onclick: function() {
      els.err.hidden = true;
      retryFn();
    } }));
    els.err.append(h("button", { class: "axo-btn", type: "button", text: L("\u0627\u062E\u062A\u064A\u0627\u0631 \u0628\u0646\u064A\u0629 \u0623\u062E\u0631\u0649", "Pick another"), onclick: function() {
      els.err.hidden = true;
      showPicker();
    } }));
    els.err.hidden = false;
  }
  var activeSys = "";
  function renderChips() {
    els.chips.textContent = "";
    var systems = ["", "skeleton", "muscles", "joints", "cardiovascular", "nervous", "respiratory", "digestive", "urinary", "sensory", "endocrine", "lymphatic", "skin", "lower-exact"];
    systems.forEach(function(sys) {
      els.chips.append(h("button", { class: "axo-chip", type: "button", "aria-pressed": String(activeSys === sys), text: sys || L("\u0627\u0644\u0643\u0644", "All"), onclick: function() {
        activeSys = sys;
        renderChips();
        renderList(els.search.value);
      } }));
    });
    QUICK.forEach(function(q) {
      els.chips.append(h("button", { class: "axo-chip", type: "button", text: q, onclick: function() {
        var x = resolve(q);
        if (x) summon([x.fj]);
      } }));
    });
  }
  function renderList(q) {
    var hits = search(q, 400);
    if (activeSys) hits = hits.filter(function(x) {
      return x.sys === activeSys;
    });
    var total = hits.length;
    hits = hits.slice(0, 80);
    els.count.textContent = L("\u0646\u062A\u0627\u0626\u062C: ", "Results: ") + total + (total > hits.length ? L(" (\u064A\u0638\u0647\u0631 \u0623\u0648\u0644 ", " (showing first ") + hits.length + ")" : "");
    els.list.textContent = "";
    var rec = recents().map(function(fj) {
      return byFj.get(fj);
    }).filter(Boolean);
    var rows = !q && !activeSys && rec.length ? rec.concat(hits.filter(function(x) {
      return rec.indexOf(x) < 0;
    })) : hits;
    if (!rows.length) {
      els.list.append(h("div", { style: "padding:16px", text: L("\u0644\u0627 \u0646\u062A\u0627\u0626\u062C \u2014 \u062C\u0631\u0651\u0628 \u0643\u0644\u0645\u0629 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629 \u0645\u062B\u0644 femur", "No results \u2014 try an English term like femur") }));
      return;
    }
    rows.forEach(function(x) {
      var row = h(
        "button",
        { class: "axo-row", type: "button", role: "option", "data-fj": x.fj, onclick: function() {
          summon([x.fj]);
        } },
        h(
          "span",
          {},
          h("span", { class: "en", text: x.en + (x.side ? " \u2014 " + x.side : "") }),
          h("span", { class: "meta", text: x.sys + " \xB7 " + x.pack })
        ),
        h("span", { class: "fj", text: x.fj })
      );
      els.list.append(row);
    });
  }
  async function showPicker() {
    clearTimeout(headTimer);
    setHeadHidden(false);
    S.mode = "pick";
    if (els.root) els.root.classList.add("axo-picking");
    S.sameh = null;
    els.banner.hidden = true;
    els.sideBtn.hidden = true;
    els.structsBtn.hidden = true;
    els.stage.hidden = true;
    els.text.hidden = true;
    els.pick.hidden = false;
    S.explainShown = false;
    S.explainPart = null;
    S.explainFj = null;
    renderExplain();
    setTitle(L("\u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629", "Summon a structure"), L("\u0627\u062E\u062A\u0631 \u0639\u0636\u0648\u0627\u060C \u0623\u0648 \u0627\u0636\u063A\u0637 \u0643\u0644\u0645\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629 \u062F\u0627\u062E\u0644 PDF/PPT \u0644\u064A\u0638\u0647\u0631 \u0645\u062C\u0633\u0645\u0647\u0627 \u0641\u0648\u0642 \u0627\u0644\u0645\u0633\u062A\u0646\u062F", "Pick a structure, or tap an anatomical word inside the PDF/PPT to summon its model above the document"));
    setNameShown(false);
    try {
      await loadIndex();
      renderChips();
      renderList(els.search.value);
      renderSamehBox();
      setTimeout(function() {
        els.search.focus({ preventScroll: true });
      }, 60);
    } catch (e) {
      showError(e.message, showPicker);
    }
  }
  function disposeScene() {
    cancelAnimationFrame(S.raf);
    S.raf = 0;
    if (S.scene) S.scene.traverse(function(o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m) {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    });
    if (S.controls) S.controls.dispose();
    if (S.renderer) {
      S.renderer.dispose();
      if (S.renderer.domElement.parentNode) S.renderer.domElement.remove();
    }
    S.scene = S.camera = S.controls = S.renderer = S.group = S.ghost = null;
    S.lastScene = null;
    S.lastPack = null;
  }
  function frameCamera(THREE, obj) {
    var box = new THREE.Box3().setFromObject(obj);
    var size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    if (obj === S.group) obj.position.sub(center);
    else if (S.group) S.group.position.sub(center);
    if (S.ghost && S.group) S.ghost.position.copy(S.group.position);
    var radius = Math.max(size.x, size.y, size.z) / 2 || 1;
    var dist = radius / Math.tan(S.camera.fov * Math.PI / 180 / 2) * 1.35;
    S.camera.position.set(dist * 0.55, dist * 0.35, dist * 0.85);
    S.camera.near = Math.max(1e-3, dist / 100);
    S.camera.far = dist * 30;
    S.camera.updateProjectionMatrix();
    S.controls.target.set(0, 0, 0);
    S.controls.minDistance = radius * 0.35;
    S.controls.maxDistance = radius * 14;
    S.controls.update();
    return radius;
  }
  function resetView() {
    if (S.three && S.group) frameCamera(S.three.THREE, S.group);
  }
  function rotateBy(deg) {
    if (!S.controls || !S.camera) return;
    var THREE = S.three.THREE, off = S.camera.position.clone().sub(S.controls.target);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180);
    S.camera.position.copy(S.controls.target).add(off);
    S.controls.update();
  }
  function zoomBy(f) {
    if (!S.controls || !S.camera) return;
    var off = S.camera.position.clone().sub(S.controls.target);
    var len = Math.min(S.controls.maxDistance, Math.max(S.controls.minDistance, off.length() / f));
    off.setLength(len);
    S.camera.position.copy(S.controls.target).add(off);
    S.controls.update();
  }
  function toggleGhost() {
    if (!S.ghost) return;
    S.ghost.visible = !S.ghost.visible;
    els.ghostBtn.setAttribute("aria-pressed", String(S.ghost.visible));
  }
  function loop() {
    if (!S.open || S.minimized || document.hidden) {
      S.raf = 0;
      return;
    }
    S.raf = requestAnimationFrame(loop);
    if (S.controls) S.controls.update();
    if (S.renderer && S.scene && S.camera) S.renderer.render(S.scene, S.camera);
  }
  function ensureLoop() {
    if (!S.raf && S.open && !S.minimized) loop();
  }
  document.addEventListener("visibilitychange", function() {
    ensureLoop();
  });
  async function summon(fjs, opts) {
    opts = opts || {};
    var items = (fjs || []).map(function(fj) {
      return typeof fj === "string" ? byFj.get(fj) : fj;
    }).filter(Boolean);
    if (!items.length) {
      showError(L("\u0628\u0646\u064A\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629", "Unknown structure"));
      return;
    }
    var my = ++S.token, t0 = performance.now();
    S.mode = "view";
    if (els.root) els.root.classList.remove("axo-picking");
    S.items = items;
    S.tris = 0;
    S.loadMs = null;
    S.exactFjs = items.map(function(x) {
      return x.fj;
    });
    S.explainPart = null;
    S.explainFj = null;
    setNameShown(false);
    renderExplain();
    els.pick.hidden = true;
    els.text.hidden = true;
    els.stage.hidden = false;
    els.err.hidden = true;
    els.structs.hidden = true;
    els.load.hidden = false;
    els.loadBar.style.width = "4%";
    setTitle(L("\u062C\u0627\u0631\u064D \u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u0627\u0644\u0639\u0636\u0648\u2026", "Summoning structure\u2026"), items.map(function(x) {
      return x.pack;
    }).join(" \xB7 "));
    try {
      var packMap = {};
      for (var pmI = 0; pmI < items.length; pmI++) {
        var pk0 = items[pmI].pack;
        if (packMap[pk0]) continue;
        packMap[pk0] = pk0;
        if (/-lod1$/.test(pk0)) {
          var full = pk0.replace(/-lod1$/, "");
          if (navigator.onLine || await packCached(full)) packMap[pk0] = full;
        }
      }
      if (my !== S.token) return;
      var needPacks = [...new Set(items.map(function(x) {
        return packMap[x.pack];
      }))];
      S.packMissing = await packsMissing(needPacks);
      if (my !== S.token) return;
      if (S.packMissing.length && !navigator.onLine) throw packMissingError(S.packMissing[0]);
      var T = await loadThree();
      if (my !== S.token) return;
      S.three = T;
      var THREE = T.THREE;
      if (!S.renderer) {
        S.renderer = new T.THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        S.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
        S.renderer.setClearColor(0, 0);
        S.renderer.outputColorSpace = THREE.SRGBColorSpace;
        S.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        S.renderer.toneMappingExposure = 1;
        els.stage.prepend(S.renderer.domElement);
        S.camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100);
        S.controls = new T.OrbitControls(S.camera, S.renderer.domElement);
        S.controls.enableDamping = true;
        S.controls.dampingFactor = 0.14;
        S.controls.enablePan = false;
        S.controls.autoRotateSpeed = 2.2;
        S.controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
        var lastStageW = 0, lastStageH = 0;
        new ResizeObserver(function() {
          var w = els.stage.clientWidth, hgt = els.stage.clientHeight;
          if (!w || !hgt) return;
          if (w === lastStageW && hgt === lastStageH) return;
          lastStageW = w;
          lastStageH = hgt;
          S.renderer.setSize(w, hgt);
          S.camera.aspect = w / hgt;
          S.camera.updateProjectionMatrix();
        }).observe(els.stage);
        var downAt = null;
        S.renderer.domElement.addEventListener("pointerdown", function(e) {
          downAt = [e.clientX, e.clientY, performance.now()];
        });
        S.renderer.domElement.addEventListener("pointerup", function(e) {
          if (!downAt || !S.group) return;
          var moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
          downAt = null;
          if (moved > 7) return;
          var r = S.renderer.domElement.getBoundingClientRect();
          var nd = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
          var ray = new THREE.Raycaster();
          ray.setFromCamera(nd, S.camera);
          var hit = ray.intersectObject(S.group, true)[0];
          if (hit) {
            var pn = bonePartNameAt(hit);
            if (pn) showPartName(pn);
            else if (S.sameh && hit.object.userData.fj) showStructName(hit.object.userData.fj);
            else setNameShown(true);
            flash(hit.object);
          }
        });
      }
      if (S.scene) {
        S.scene.traverse(function(o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m) {
            m.dispose();
          });
        });
      }
      S.scene = new THREE.Scene();
      S.scene.add(new THREE.HemisphereLight(16777215, 9081e3, 1.15));
      var key = new THREE.DirectionalLight(16777215, 2);
      key.position.set(2.5, 3.5, 3);
      S.scene.add(key);
      var fill = new THREE.DirectionalLight(14674175, 0.8);
      fill.position.set(-3, 1, -2.5);
      S.scene.add(fill);
      S.group = new THREE.Group();
      S.scene.add(S.group);
      S.ghost = new THREE.Group();
      S.ghost.visible = false;
      S.scene.add(S.ghost);
      els.ghostBtn.setAttribute("aria-pressed", "false");
      var packs = needPacks;
      var tris = 0;
      for (var pi = 0; pi < packs.length; pi++) {
        var pack = packs[pi];
        els.loadTxt.textContent = L("\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 ", "Loading ") + pack + "\u2026";
        var got;
        try {
          got = await fetchPack(pack, function(f) {
            if (f >= 0) els.loadBar.style.width = Math.round(8 + 70 * ((pi + f) / packs.length)) + "%";
          });
        } catch (pe) {
          var lod = Object.keys(packMap).find(function(k) {
            return packMap[k] === pack && k !== pack;
          });
          if (!lod) throw packMissingError(pack);
          try {
            got = await fetchPack(lod);
            packMap[lod] = lod;
            packs[pi] = lod;
            pack = lod;
          } catch (pe2) {
            throw packMissingError(pack);
          }
        }
        if (my !== S.token) return;
        S.packFrom = got.from;
        var loader = new T.GLTFLoader();
        loader.setMeshoptDecoder(T.MeshoptDecoder);
        var gltf = await loader.parseAsync(got.buf, "");
        if (my !== S.token) return;
        var ghostClone = gltf.scene.clone(true);
        ghostClone.traverse(function(o) {
          if (o.isMesh) {
            ensureNormals(o);
            o.material = new THREE.MeshStandardMaterial({ color: 10134720, transparent: true, opacity: 0.13, depthWrite: false, roughness: 0.9 });
          }
        });
        S.ghost.add(ghostClone);
        items.filter(function(x) {
          return packMap[x.pack] === pack;
        }).forEach(function(x) {
          var node = null;
          gltf.scene.traverse(function(o) {
            if (!node && o.name === x.fj) node = o;
          });
          if (!node) throw new Error(L("\u0644\u0645 \u062A\u0648\u062C\u062F \u0627\u0644\u0628\u0646\u064A\u0629 ", "Structure not found in pack: ") + x.fj);
          var clone = node.clone(true);
          clone.userData.fj = x.fj;
          clone.traverse(function(o) {
            o.userData.fj = x.fj;
          });
          var partIdx = 0;
          clone.traverse(function(o) {
            if (o.isMesh && !o.userData.axoOutline) {
              ensureNormals(o);
              if (isBone(x)) paintBone(THREE, o, x, partIdx++);
              else {
                o.material = (Array.isArray(o.material) ? o.material : [o.material]).map(function(m) {
                  var c = m.clone();
                  c.side = THREE.DoubleSide;
                  return c;
                });
                if (o.material.length === 1) o.material = o.material[0];
              }
              var g = o.geometry;
              tris += g.index ? g.index.count / 3 : g.attributes.position ? g.attributes.position.count / 3 : 0;
            }
          });
          S.group.add(clone);
        });
      }
      els.loadBar.style.width = "100%";
      frameCamera(THREE, S.group);
      if (opts.primaryFj) {
        var prim = null;
        S.group.traverse(function(o) {
          if (!prim && o.userData.fj === opts.primaryFj) prim = o;
        });
        if (prim) {
          frameCamera(THREE, prim);
          prim.traverse(function(o) {
            if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m) {
              if (m.emissive && m.color) m.emissive.copy(m.color).multiplyScalar(0.22);
            });
          });
        }
      }
      if (opts.yaw) rotateBy(opts.yaw);
      S.tris = Math.round(tris);
      S.loadMs = Math.round(performance.now() - t0);
      els.load.hidden = true;
      setTitle(
        L("\u0639\u0636\u0648 \u0645\u0633\u062A\u062F\u0639\u0649 \u2014 \u0627\u0636\u063A\u0637\u0647 \u0644\u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0627\u0633\u0645", "Structure summoned \u2014 tap it to reveal its name"),
        items.map(function(x) {
          return x.fj;
        }).join(", ") + " \xB7 " + packs.join(" \xB7 ") + " \xB7 " + S.loadMs + "ms \xB7 " + S.tris.toLocaleString() + " tris"
      );
      els.foot.textContent = "BodyParts3D \xA9 DBCLS \xB7 CC BY 4.0 \xB7 " + L("\u0627\u0644\u0645\u0635\u062F\u0631: ", "from: ") + (S.packFrom || "") + " \xB7 " + S.loadMs + "ms";
      items.forEach(function(x) {
        pushRecent(x.fj);
      });
      if (!opts.noSave) savePageLink(items.map(function(x) {
        return x.fj;
      }), S.sameh ? S.sameh.id : null);
      ensureLoop();
      armHeadAutoHide();
      window.dispatchEvent(new CustomEvent("apex:anatomy-summon", { detail: { fjs: items.map(function(x) {
        return x.fj;
      }), loadMs: S.loadMs } }));
    } catch (e) {
      if (my !== S.token) return;
      els.load.hidden = true;
      showError(String(e && e.message || e), function() {
        summon(fjs, opts);
      });
    }
  }
  function flash(obj) {
    if (!obj || !obj.material) return;
    var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach(function(m) {
      if (m.emissive) {
        var old = m.emissive.getHex();
        m.emissive.copy(m.color).multiplyScalar(0.55);
        setTimeout(function() {
          m.emissive.setHex(old);
        }, 450);
      }
    });
  }
  var SAMEH = null, samehPromise = null, samehById = /* @__PURE__ */ new Map(), samehByPage = /* @__PURE__ */ new Map();
  function loadSameh() {
    if (SAMEH) return Promise.resolve(SAMEH);
    if (samehPromise) return samehPromise;
    samehPromise = (async function() {
      var txt = null;
      try {
        var r = await fetch(url(CFG.samehMap));
        if (r.ok) txt = await r.text();
      } catch (e) {
      }
      if (!txt) {
        try {
          var c = await caches.open(CFG.cacheName);
          var hit = await c.match(CFG.samehMap);
          if (hit) txt = await hit.text();
        } catch (e) {
        }
      }
      if (!txt) throw new Error(L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u062E\u0631\u064A\u0637\u0629 \u0633\u0627\u0645\u062D", "Could not load the Sameh map"));
      SAMEH = JSON.parse(txt);
      SAMEH.entries.forEach(function(e) {
        samehById.set(e.id, e);
        var pg = e.pdfPage != null ? e.pdfPage : e.page;
        if (!samehByPage.has(pg)) samehByPage.set(pg, []);
        samehByPage.get(pg).push(e);
      });
      try {
        var c2 = await caches.open(CFG.cacheName);
        await c2.put(CFG.samehMap, new Response(txt));
      } catch (e) {
      }
      return SAMEH;
    })();
    samehPromise.catch(function() {
      samehPromise = null;
    });
    return samehPromise;
  }
  function resolveSameh(imageId) {
    return samehById.get(imageId) || null;
  }
  function samehForPage(page) {
    return samehByPage.get(page) || [];
  }
  function isSamehDoc(root) {
    var cur = window.APEX_CURSOR || {};
    if (/sameh|سامح|lower.?limb/i.test(String(cur.name || ""))) return true;
    if (root && root.closest && root.closest(".an-private")) return true;
    return false;
  }
  function fjsForSide(entry, side) {
    var out = [];
    entry.structures.forEach(function(st) {
      if (st.altOf) return;
      if (side === "pair" || !st.sides.length) {
        out.push.apply(out, st.all);
        return;
      }
      var hit = st.sides.filter(function(x) {
        return x.side === side;
      });
      if (hit.length) out.push.apply(out, hit.map(function(x) {
        return x.fj;
      }));
      else out.push.apply(out, st.all);
    });
    return out;
  }
  function cycleSide() {
    if (!S.sameh) return;
    S.side = S.side === "pair" ? "left" : S.side === "left" ? "right" : "pair";
    els.sideBtn.textContent = L("\u0627\u0644\u062C\u0647\u0629: ", "Side: ") + (S.side === "pair" ? L("\u0632\u0648\u062C", "pair") : S.side === "left" ? L("\u064A\u0633\u0627\u0631", "left") : L("\u064A\u0645\u064A\u0646", "right"));
    summon(fjsForSide(S.sameh, S.side), { primaryFj: S.sameh.primary });
  }
  function structLabel(st, fj) {
    var mesh = byFj.get(fj) || {};
    var fma = st.fma || (st.sides.find(function(x) {
      return x.fj === fj;
    }) || {}).fma;
    var fmaTxt = fma ? " \xB7 " + fma : st.fmaCross ? " \xB7 FMA cross-ref: " + st.fmaCross : /^ZA/.test(fj) ? " \xB7 ZA (no FMA)" : "";
    if (st.status === "proxy") return "\u0628\u062F\u064A\u0644 \u0645\u0639\u0644\u0646 (mesh): " + (mesh.en || fj) + " \u2014 \u0644\u064A\u0633\u062A \u0627\u0644\u0628\u0646\u064A\u0629 \u0627\u0644\u0645\u0633\u0645\u0627\u0629 \u0646\u0641\u0633\u0647\u0627 \xB7 Declared proxy mesh \u2014 not the named structure itself \xB7 " + fj + fmaTxt;
    return (mesh.en || st.en || fj) + (mesh.side ? " \u2014 " + mesh.side : "") + " \xB7 " + fj + fmaTxt;
  }
  function showStructName(fj) {
    if (!S.sameh) {
      setNameShown(true);
      return;
    }
    var st = S.sameh.structures.find(function(x) {
      return x.all.indexOf(fj) >= 0;
    });
    els.nameChip.textContent = "";
    els.nameChip.append(h("b", { text: st ? structLabel(st, fj) : fj }));
    els.nameChip.hidden = false;
    S.nameShown = true;
    els.nameBtn.setAttribute("aria-pressed", "true");
    S.explainPart = null;
    S.explainFj = fj;
    renderExplain();
  }
  function renderStructList(entry) {
    els.structs.textContent = "";
    els.structs.append(h("div", { style: "font-weight:800;padding:4px 2px", text: entry.id + " \xB7 " + (entry.titleEn || "") }));
    entry.structures.forEach(function(st) {
      if (st.altOf) return;
      st.all.forEach(function(fj) {
        if (S.exactFjs.indexOf(fj) < 0) return;
        var row = h(
          "button",
          { class: "axo-row", type: "button", "data-fj": fj, onclick: function() {
            focusFj(fj);
          } },
          h("span", {}, h("span", { class: "en", text: structLabel(st, fj) }), h("span", { class: "meta", text: fj === entry.primary ? "\u2605 primary" : "" })),
          h("span", { class: "fj", text: fj })
        );
        els.structs.append(row);
      });
    });
    if (entry.cards && entry.cards.length) {
      els.structs.append(h("button", { class: "axo-btn", type: "button", text: L("\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u062F\u0631\u0633 ", "Lesson cards ") + entry.cards.join(" \xB7 "), onclick: function() {
        window.dispatchEvent(new CustomEvent("apex:sameh-cards", { detail: { guids: entry.cards, imageId: entry.id } }));
      } }));
    }
  }
  function focusFj(fj) {
    if (!S.group || !S.three) return;
    var node = null;
    S.group.traverse(function(o) {
      if (!node && o.userData.fj === fj && o.children.length) node = o;
    });
    if (node) frameCamera(S.three.THREE, node);
    showStructName(fj);
  }
  function samehBanners(entry) {
    els.banner.textContent = "";
    var hasProxy = entry.structures.some(function(x) {
      return x.status === "proxy";
    }) || entry.model === "proxy";
    if (hasProxy) els.banner.append(h("div", { class: "proxy", text: "\u26A0 \u0628\u062F\u064A\u0644 \u0645\u0639\u0644\u0646 \u2014 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0645\u0639\u0631\u0648\u0636 \u0628\u062F\u064A\u0644 \u0645\u0635\u0631\u062D \u0628\u0647 \u0648\u0644\u064A\u0633 \u0627\u0644\u0628\u0646\u064A\u0629 \u0627\u0644\u0645\u0633\u0645\u0627\u0629 \u0646\u0641\u0633\u0647\u0627\u061B \u0646\u0635 \u0627\u0644\u062F\u0631\u0633 \u0647\u0648 \u0627\u0644\u0645\u0631\u062C\u0639. \xB7 Declared proxy \u2014 the mesh shown is a declared substitute, not the named structure itself; the lesson text is primary. " + (entry.titleEn || "") }));
    if (entry.partial) els.banner.append(h("div", { class: "partial", text: L(entry.partial.ar, entry.partial.en) }));
    if (!entry.verified) els.banner.append(h("div", { class: "scaffold", text: L("\u0631\u0628\u0637 \u0645\u0648\u0636\u0648\u0639\u064A \u0645\u0646 \u062E\u0631\u064A\u0637\u0629 \u0633\u0627\u0645\u062D \u2014 \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0644\u0645 \u062A\u064F\u062A\u062D\u0642\u0642 \u0628\u0639\u062F \u0645\u0646 \u0627\u0644\u0640PDF \u0627\u0644\u0623\u0635\u0644\u064A \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.", "Topic-level link from the Sameh map \u2014 the real figure is not yet verified against the original PDF on your device.") }));
    els.banner.hidden = !els.banner.children.length;
  }
  async function openSameh(imageId, opts) {
    opts = opts || {};
    buildShell();
    if (!S.open) {
      S.snapshot = snapshotReader(opts.root || document.querySelector(".pdf-viewer, .ppt-viewer"));
      S.open = true;
      S.minimized = false;
      els.root.hidden = false;
      els.mini.hidden = true;
    }
    try {
      await loadIndex();
      await loadSameh();
      var entry = resolveSameh(imageId);
      if (!entry) {
        showPicker();
        showError(L("\u062E\u0627\u0646\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629: ", "Unknown slot: ") + imageId);
        return;
      }
      S.sameh = entry;
      S.side = "pair";
      els.sideBtn.hidden = false;
      els.structsBtn.hidden = false;
      els.sideBtn.textContent = L("\u0627\u0644\u062C\u0647\u0629: \u0632\u0648\u062C", "Side: pair");
      if (entry.model === "absent" || !entry.structures.length) {
        S.mode = "text";
        if (els.root) els.root.classList.add("axo-picking");
        S.items = [];
        S.exactFjs = [];
        S.tris = 0;
        S.loadMs = null;
        S.packFrom = null;
        els.pick.hidden = true;
        els.stage.hidden = true;
        els.text.hidden = false;
        setTitle(entry.id + " \xB7 " + (entry.lesson || ""), entry.titleEn || "");
        els.text.textContent = "";
        els.text.append(
          h("h3", { style: "margin:0", text: (entry.titleAr || "") + (entry.titleEn ? " \u2014 " + entry.titleEn : "") }),
          h("p", { text: L("\u0644\u0627 \u0646\u0645\u0648\u0630\u062C \u062B\u0644\u0627\u062B\u064A \u0644\u0647\u0630\u0627 \u0627\u0644\u062F\u0631\u0633 (absent) \u2014 \u0644\u0648\u062D\u0629 \u0646\u0635\u064A\u0629 \u0641\u0642\u0637\u060C \u0644\u0645 \u064A\u064F\u0633\u062A\u062F\u0639\u064E \u0623\u064A \u0646\u0645\u0648\u0630\u062C.", "No 3D model exists for this lesson (absent) \u2014 text-only panel; no model was summoned.") }),
          h("p", { style: "opacity:.75", text: L("\u0631\u0628\u0637 \u0645\u0648\u0636\u0648\u0639\u064A \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0635\u0648\u0631\u0629 \u0641\u064A \u0627\u0644\u0640PDF \u0627\u0644\u0623\u0635\u0644\u064A \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.", "Topic-level link pending figure verification against the original PDF on your device.") })
        );
        if (entry.cards && entry.cards.length) els.text.append(h("button", { class: "axo-btn", type: "button", text: L("\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u062F\u0631\u0633 ", "Lesson cards ") + entry.cards.join(" \xB7 "), onclick: function() {
          window.dispatchEvent(new CustomEvent("apex:sameh-cards", { detail: { guids: entry.cards, imageId: entry.id } }));
        } }));
        return;
      }
      var prim = entry.structures.find(function(x) {
        return x.fj === entry.primary;
      });
      var yaw = prim && prim.view ? prim.view.yaw || 0 : 0;
      samehBanners(entry);
      await summon(fjsForSide(entry, "pair"), { primaryFj: entry.primary, yaw });
      setTitle(entry.id + " \xB7 " + (entry.lesson || "") + " \u2014 " + (entry.titleEn || ""), els.sub.textContent);
      renderStructList(entry);
      window.dispatchEvent(new CustomEvent("apex:sameh-summon", { detail: { imageId: entry.id, lesson: entry.lesson, fjs: S.exactFjs.slice(), model: entry.model } }));
    } catch (e) {
      showError(String(e && e.message || e), function() {
        openSameh(imageId, opts);
      });
    }
  }
  function renderSamehBox() {
    var root = S.snapshot && S.snapshot.root;
    if (!isSamehDoc(root)) {
      els.samehBox.hidden = true;
      return;
    }
    loadSameh().then(function() {
      var page = (window.APEX_CURSOR || {}).page;
      var slots = page ? samehForPage(page) : [];
      els.samehBox.textContent = "";
      els.samehBox.append(h("div", { style: "font-weight:800", text: L("\u0633\u0627\u0645\u062D \u2014 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \xB7 \u0635\u0641\u062D\u0629 ", "Sameh \u2014 Lower limb \xB7 page ") + (page || "?") }));
      if (!slots.length) els.samehBox.append(h("div", { style: "opacity:.75;font-size:.85rem", text: L("\u0644\u0627 \u062E\u0627\u0646\u0627\u062A \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 (\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u063A\u0637\u0649 3\u2013134).", "No slots linked to this page (covered range 3\u2013134).") }));
      slots.forEach(function(e) {
        els.samehBox.append(h(
          "button",
          { class: "axo-row", type: "button", "data-sameh": e.id, onclick: function() {
            openSameh(e.id);
          } },
          h(
            "span",
            {},
            h("span", { class: "en", text: e.id + " \xB7 " + (e.lesson || "") + " \u2014 " + (e.titleEn || "") }),
            h("span", { class: "meta", text: (e.titleAr || "") + (e.model === "proxy" ? " \xB7 \u26A0 proxy" : e.model === "absent" ? " \xB7 " + L("\u0646\u0635\u064A \u0641\u0642\u0637", "text only") : "") })
          ),
          h("span", { class: "fj", text: e.primary || "\u2014" })
        ));
      });
      els.samehBox.hidden = false;
    }).catch(function() {
      els.samehBox.hidden = true;
    });
  }
  function open(opts) {
    opts = opts || {};
    buildShell();
    if (!S.open || S.minimized) {
      S.snapshot = snapshotReader(opts.root || document.querySelector(".pdf-viewer, .ppt-viewer"));
      S.open = true;
      S.minimized = false;
      els.root.hidden = false;
      els.mini.hidden = true;
      restorePos();
    }
    if (opts.sameh || opts.imageId) {
      openSameh(opts.sameh || opts.imageId, opts);
      return;
    }
    if (opts.wordHit && opts.wordHit.item) {
      var hit0 = opts.wordHit;
      S.wordLink = { word: opts.word || hit0.phrase, phrase: hit0.phrase, page: opts.page || (window.APEX_CURSOR || {}).page || null, color: opts.highlightColor || null };
      S.explainShown = !explainOff();
      summon([hit0.item.fj]).then(function() {
        if (hit0.part) {
          S.explainPart = { label: hit0.part, bone: hit0.boneEn || hit0.item.en, color: PART_COLORS[0] };
          showPartName(S.explainPart);
        }
        renderExplain();
      });
      ensureLoop();
      return;
    }
    if (opts.fj || opts.fjs || opts.query) {
      loadIndex().then(function() {
        var list = opts.fjs || (opts.fj ? [opts.fj] : []);
        if (opts.query) {
          var hit = resolveWordText(opts.query);
          if (hit) {
            open(Object.assign({}, opts, { query: null, wordHit: hit, word: String(opts.query).trim() }));
            return;
          }
          if (opts.onlyIfHit) return;
          showPicker().then(function() {
            els.search.value = String(opts.query).trim();
            renderList(els.search.value);
          });
          return;
        }
        if (list.length) summon(list);
        else showPicker();
      }).catch(function(e) {
        showPicker();
        showError(e.message);
      });
    } else {
      var saved = savedForPage(S.snapshot && S.snapshot.root);
      if (saved && (saved.samehId || saved.fjs.length)) {
        if (saved.samehId) openSameh(saved.samehId, opts);
        else loadIndex().then(function() {
          summon(saved.fjs);
        }).catch(function() {
          showPicker();
        });
      } else showPicker();
    }
    ensureLoop();
  }
  function minimize() {
    if (!S.open) return;
    clearTimeout(headTimer);
    S.minimized = true;
    cancelAnimationFrame(S.raf);
    S.raf = 0;
    els.root.hidden = true;
    els.mini.hidden = false;
    document.documentElement.style.overflow = "";
    restoreReader();
  }
  function restore() {
    if (!S.open) return;
    S.minimized = false;
    S.snapshot = snapshotReader(S.snapshot && S.snapshot.root);
    els.root.hidden = false;
    els.mini.hidden = true;
    restorePos();
    ensureLoop();
    armHeadAutoHide();
  }
  function close() {
    if (!S.open) return;
    clearTimeout(headTimer);
    try {
      dismissedKey = pageLinkKey(S.snapshot && S.snapshot.root);
    } catch (e) {
      dismissedKey = null;
    }
    S.token++;
    var res = restoreReader();
    S.open = false;
    S.minimized = false;
    els.root.hidden = true;
    els.mini.hidden = true;
    document.documentElement.style.overflow = "";
    disposeScene();
    S.items = [];
    S.exactFjs = [];
    S.sameh = null;
    S.nameShown = false;
    S.explainShown = false;
    S.explainPart = null;
    S.explainFj = null;
    S.wordLink = null;
    S.snapshot = null;
    els.banner.hidden = true;
    renderExplain();
    window.dispatchEvent(new CustomEvent("apex:anatomy-close", { detail: res }));
  }
  function state() {
    return {
      open: S.open,
      minimized: S.minimized,
      autoHidden: !!S.autoHidden,
      mode: S.mode,
      nameShown: S.nameShown,
      explainShown: !!S.explainShown,
      explainPart: S.explainPart ? S.explainPart.label : null,
      wordLink: S.wordLink,
      fjs: S.items.map(function(x) {
        return x.fj;
      }),
      ens: S.items.map(function(x) {
        return x.en;
      }),
      packs: [...new Set(S.items.map(function(x) {
        return x.pack;
      }))],
      loadMs: S.loadMs,
      tris: S.tris,
      packFrom: S.packFrom,
      packMissing: (S.packMissing || []).slice(),
      cam: S.camera ? S.camera.position.toArray().map(function(v) {
        return +v.toFixed(3);
      }) : null,
      dist: S.camera && S.controls ? +S.camera.position.distanceTo(S.controls.target).toFixed(3) : null,
      ghost: !!(S.ghost && S.ghost.visible),
      snapshot: S.snapshot ? { kind: S.snapshot.kind, page: S.snapshot.page, st: S.snapshot.st } : null,
      canvas: !!(S.renderer && S.renderer.domElement.isConnected),
      exactFjs: S.exactFjs.slice(),
      side: S.side,
      sameh: S.sameh ? { id: S.sameh.id, lesson: S.sameh.lesson, model: S.sameh.model, primary: S.sameh.primary, proxy: S.sameh.structures.some(function(x) {
        return x.status === "proxy";
      }), banner: !els.banner.hidden } : null
    };
  }
  function makeBtn(kind) {
    var b = h("button", { class: "btn ghost sm axo-summon", type: "button", "aria-label": L("\u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u0639\u0636\u0648 \u0645\u0646 \u0627\u0644\u062A\u0634\u0631\u064A\u062D", "Summon anatomy structure"), title: L("\u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u0639\u0636\u0648 \u0645\u0646 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0641\u0648\u0642 \u0627\u0644\u0645\u0633\u062A\u0646\u062F", "Summon an anatomy structure above the document") });
    b.textContent = kind === "float" ? "\u{1F9B4}" : L("\u{1F9B4} \u062A\u0634\u0631\u064A\u062D", "\u{1F9B4} Anatomy");
    b.onclick = function(e) {
      e.stopPropagation();
      open({ root: b.closest(".pdf-viewer, .ppt-viewer") });
    };
    return b;
  }
  function inject(root) {
    wireWordLink(root);
    if (root && root.classList.contains("ppt-viewer")) {
      root.dataset.axo = "1";
      return;
    }
    if (root && root.classList.contains("pdf-viewer")) {
      root.dataset.axo = "1";
      var fl0 = root.querySelector(".rd-float");
      if (fl0 && !fl0.querySelector(".axo-summon")) fl0.append(makeBtn("float"));
      return;
    }
    if (!root || root.dataset.axo) {
    } else {
      root.dataset.axo = "1";
      var bar = root.querySelector(".pdf-bar");
      if (bar && !bar.querySelector(".axo-summon")) {
        var grow = bar.querySelector(".grow");
        bar.insertBefore(makeBtn("bar"), grow || null);
      }
      var strip = root.querySelector(".pdf-tools-strip");
      if (strip && !strip.querySelector(".axo-summon")) strip.append(makeBtn("strip"));
    }
    var fl = root.querySelector(".rd-float");
    if (fl && !fl.querySelector(".axo-summon")) fl.append(makeBtn("float"));
  }
  function readerVisible(root) {
    if (!root || !root.isConnected) return false;
    var r = root.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    var cs2 = getComputedStyle(root);
    if (cs2.display === "none" || cs2.visibility === "hidden") return false;
    var cx = Math.min(window.innerWidth - 2, Math.max(2, r.left + r.width / 2));
    var cy = Math.min(window.innerHeight - 2, Math.max(2, r.top + r.height / 2));
    var el = document.elementFromPoint(cx, cy);
    return !!el && (el === root || root.contains(el) || els.root && els.root.contains(el));
  }
  function placeGuard() {
    if (!S.open || S.minimized) return;
    var root = S.snapshot && S.snapshot.root;
    if (root && !root.isConnected) {
      close();
      return;
    }
    var vis = readerVisible(root);
    if (!vis && !S.autoHidden) {
      S.autoHidden = true;
      els.root.hidden = true;
      els.mini.hidden = true;
      cancelAnimationFrame(S.raf);
      S.raf = 0;
    } else if (vis && S.autoHidden) {
      S.autoHidden = false;
      els.root.hidden = false;
      ensureLoop();
    }
  }
  function scan() {
    document.querySelectorAll(".pdf-viewer, .ppt-viewer").forEach(inject);
    if (S.open) {
      placeGuard();
      return;
    }
    var root = document.querySelector(".pdf-viewer, .ppt-viewer");
    if (!root || !readerVisible(root)) {
      autoKey = null;
      return;
    }
    var saved = savedForPage(root);
    if (dismissedKey && (!saved || saved.key !== dismissedKey)) dismissedKey = null;
    if (!saved || saved.key === dismissedKey || saved.key === autoKey) return;
    autoKey = saved.key;
    open({ root });
  }
  var mo = new MutationObserver(function() {
    scan();
  });
  function start() {
    css();
    scan();
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(function() {
      if (S.open) placeGuard();
    }, 900);
    loadIndex().catch(function() {
    });
    var warm = function() {
      if (navigator.onLine) loadThree().catch(function() {
      });
    };
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 8e3 });
    else setTimeout(warm, 4e3);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.addEventListener("apex:summon-anatomy", function(e) {
    open(e.detail || {});
  });
  window.ApexAnatomyOverlay = {
    version: "1.4",
    boneColor,
    isBone,
    open,
    close,
    minimize,
    restore,
    summon: function(fjs) {
      open({ fjs: Array.isArray(fjs) ? fjs : [fjs] });
    },
    summonQuery: function(q) {
      open({ query: q });
    },
    state,
    rotateBy,
    zoomBy,
    resetView,
    setNameShown,
    setExplainShown,
    explanationText,
    resolveWord: function(text) {
      return loadIndex().then(function() {
        return resolveWordText(text);
      });
    },
    search,
    resolve,
    ready: function(fj) {
      return loadIndex().then(function() {
        return engineMissing();
      }).then(function(m) {
        var out = { index: true, engineMissing: m.length };
        if (!fj) return out;
        var x = byFj.get(fj) || resolve(fj);
        if (!x) return out;
        return packsMissing([x.pack]).then(function(pm) {
          out.pack = x.pack;
          out.packMissing = pm;
          return out;
        });
      });
    },
    packStatus: function(pack) {
      return packCached(pack).then(function(c) {
        return { pack, cached: c };
      });
    },
    _scan: scan,
    openSameh,
    resolveSameh: function(id) {
      return loadSameh().then(function() {
        return resolveSameh(id);
      });
    },
    samehForPage: function(p) {
      return loadSameh().then(function() {
        return samehForPage(p);
      });
    },
    setSide: function(side) {
      if (S.sameh) {
        S.side = side;
        summon(fjsForSide(S.sameh, side), { primaryFj: S.sameh.primary });
      }
    },
    focusFj
  };
})();
