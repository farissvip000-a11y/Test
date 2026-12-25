(function() {
  "use strict";
  if (window.ApexMindMap) return;
  var SCHEMA = 1;
  var LINK_SOURCE = "BodyParts3D 4.0 overlay index";
  var MODEL_VERSION = "BodyParts3D 4.0";
  var INDEX_URL = "apex-anatomy-overlay-index.json";
  var ANATOMY_CACHE = "apex-anatomy-bp3d-v2";
  var RELATIONS = [
    "Derivative of",
    "Part of",
    "Contains",
    "Supplied by",
    "Drained by",
    "Innervated by",
    "Originates from",
    "Develops into",
    "Connected to",
    "Functionally related to",
    "Custom"
  ];
  var REL_STATUSES = ["unverified", "checked", "student-notes"];
  var TEMPLATE_SOURCE = "Fariss mind-map image 2026-12-22 (student notes)";
  var COLORS = ["#2e7cd6", "#e4572e", "#17a398", "#e8a100", "#7c4dbd", "#e63946", "#2a9d8f", "#4361ee"];
  var MAX_IMPORT_BYTES = 2 * 1024 * 1024, MAX_DEPTH = 12, MAX_NODES = 2e3, MAX_TEXT = 300;
  var ar = function() {
    return (document.documentElement.lang || "ar") !== "en";
  };
  var L = function(a, e) {
    return ar() ? a : e;
  };
  var uid = function() {
    return "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  };
  var nowISO = function() {
    return (/* @__PURE__ */ new Date()).toISOString();
  };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(cls, text, onclick, label) {
    var b = el("button", cls, text);
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    if (onclick) b.addEventListener("click", onclick);
    return b;
  }
  var esc = function(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  function createNode(text, opts) {
    opts = opts || {};
    var n = { id: opts.id || uid(), text: String(text || "").slice(0, MAX_TEXT), children: [] };
    if (opts.desc) n.desc = String(opts.desc).slice(0, 1e3);
    if (opts.relation) n.relation = opts.relation;
    if (opts.relationCustom) n.relationCustom = String(opts.relationCustom).slice(0, 80);
    if (opts.relSource) n.relSource = String(opts.relSource).slice(0, 300);
    if (opts.relStatus && REL_STATUSES.indexOf(opts.relStatus) >= 0) n.relStatus = opts.relStatus;
    if (opts.relNote) n.relNote = String(opts.relNote).slice(0, 500);
    if (opts.color) n.color = opts.color;
    if (opts.collapsed) n.collapsed = true;
    if (opts.fj) {
      n.fj = opts.fj;
      n.en = opts.en || n.text;
      if (opts.side) n.side = opts.side;
      if (opts.sys) n.sys = opts.sys;
      n.linkSource = LINK_SOURCE;
      n.modelVersion = MODEL_VERSION;
      n.linkStatus = opts.linkStatus || "linked";
    }
    return n;
  }
  function createMap(title, centerNode, meta) {
    meta = meta || {};
    return {
      id: meta.id || "map-" + uid(),
      title: String(title || "").slice(0, 200) || L("\u062E\u0631\u064A\u0637\u0629 \u062C\u062F\u064A\u062F\u0629", "New map"),
      schemaVersion: SCHEMA,
      createdAt: meta.createdAt || nowISO(),
      updatedAt: nowISO(),
      source: meta.source || "",
      objective: meta.objective || "",
      note: meta.note || "",
      viewport: meta.viewport || null,
      changeLog: Array.isArray(meta.changeLog) ? meta.changeLog : [],
      root: centerNode
    };
  }
  function walk(node, fn, depth, parent, path) {
    depth = depth || 0;
    path = path || [];
    fn(node, depth, parent || null, path);
    (node.children || []).forEach(function(c) {
      walk(c, fn, depth + 1, node, path.concat(node));
    });
  }
  function countNodes(root) {
    var n = 0;
    walk(root, function() {
      n++;
    });
    return n;
  }
  function findNode(root, id) {
    var hit = null;
    walk(root, function(node, depth, parent, path) {
      if (!hit && node.id === id) hit = { node, parent, depth, path };
    });
    return hit;
  }
  function addNode(map, parentId, text, opts) {
    var hit = findNode(map.root, parentId);
    if (!hit) throw new Error("parent not found: " + parentId);
    var n = createNode(text, opts);
    hit.node.children.push(n);
    hit.node.collapsed = false;
    map.updatedAt = nowISO();
    return n;
  }
  function findByFj(root, fj) {
    var hit = null;
    walk(root, function(node) {
      if (!hit && node.fj === fj) hit = node;
    });
    return hit;
  }
  function logChange(map, nodeId, field2, from, to, source) {
    if (!Array.isArray(map.changeLog)) map.changeLog = [];
    map.changeLog.push({
      at: nowISO(),
      nodeId: nodeId || "",
      field: field2,
      from: String(from == null ? "" : from).slice(0, 200),
      to: String(to == null ? "" : to).slice(0, 200),
      source: String(source || "").slice(0, 300)
    });
    if (map.changeLog.length > 100) map.changeLog = map.changeLog.slice(-100);
  }
  function relStatusOf(n) {
    if (!n.relation) return "";
    return REL_STATUSES.indexOf(n.relStatus) >= 0 ? n.relStatus : "unverified";
  }
  function tplNode(spec, color) {
    var n = createNode(spec[0], {
      relation: "Derivative of",
      color: color || void 0,
      relSource: TEMPLATE_SOURCE,
      relStatus: "unverified"
    });
    n.children = (spec[1] || []).map(function(c) {
      return tplNode(c);
    });
    return n;
  }
  function templateGermLayers() {
    var root = createNode("Derivatives of the three germ layers");
    var ecto = tplNode(["Ectoderm", [
      ["Surface ectoderm", [
        ["Skin", [["Epidermis"], ["Hair"], ["Nails"]]],
        ["Enamel of teeth"],
        ["Sebaceous"],
        ["Sweat gland"],
        ["Mammary gland"],
        ["Internal ear"],
        ["Lens"]
      ]],
      ["Neuroectoderm", [
        ["Neural tube", [["CNS"], ["Retina and iris muscles"], ["Pineal body"]]],
        ["Neural crest", [
          ["Cranial ganglia"],
          ["Pia and arachnoid"],
          ["Schwann cells"],
          ["Melanocytes"],
          ["Suprarenal medulla"],
          ["Ganglionic cells"]
        ]]
      ]]
    ]], COLORS[0]);
    var meso = tplNode(["Mesoderm", [
      ["Axial", [["Primitive streak"], ["Primitive node"], ["Notochord"]]],
      ["Paraxial", [
        ["Somites", [
          ["Sclerotome", [["Axial skeleton", [["Bone"], ["Cartilage"]]]]],
          ["Dermomyotome", [
            ["Myotome", [["Muscles"]]],
            ["Dermatome", [["Dermis of the skin"]]]
          ]]
        ]]
      ]],
      ["Intermediate", [["Urinary system"], ["Genital system"]]],
      ["Lateral", [
        ["Somatic", [
          ["Voluntary muscles of chest and abdomen"],
          ["Parietal layer of pleura and peritoneum"]
        ]],
        ["Splanchnic", [["Smooth muscle"], ["Involuntary muscles"]]]
      ]],
      ["Cardiogenic plate", [["Heart"]]],
      ["Septum transversum", [
        ["Diaphragm central part"],
        ["Capsule of liver"],
        ["Ligaments of the liver"],
        ["Ventral mesogastrium"],
        ["Fibrous pericardium"]
      ]],
      ["Intraembryonic coelom", [
        ["Three cavities", [["Pericardial"], ["Pleural"], ["Peritoneal"]]]
      ]]
    ]], COLORS[1]);
    var endo = tplNode(["Endoderm", [
      ["Epithelial lining", [
        ["Tympanic cavity"],
        ["Urethra"],
        ["Urinary bladder"],
        ["Respiratory tract"],
        ["Gastrointestinal tract"]
      ]]
    ]], COLORS[2]);
    root.children = [ecto, meso, endo];
    return createMap("Derivatives of the three germ layers", root, {
      source: TEMPLATE_SOURCE,
      objective: L("\u062D\u0641\u0638 \u0645\u0634\u062A\u0642\u0627\u062A \u0627\u0644\u0637\u0628\u0642\u0627\u062A \u0627\u0644\u062C\u0631\u062B\u0648\u0645\u064A\u0629 \u0627\u0644\u062B\u0644\u0627\u062B \u0648\u0631\u0628\u0637\u0647\u0627 \u0628\u0627\u0644\u0623\u0639\u0636\u0627\u0621", "Learn the derivatives of the three germ layers"),
      note: L(
        "\u0642\u0627\u0644\u0628 \u0645\u0628\u0633\u0651\u0637 \u0645\u0646 \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0637\u0627\u0644\u0628 \u2014 \u0644\u064A\u0633 \u0645\u0631\u062C\u0639\u064B\u0627 \u0645\u0648\u062B\u0651\u0642\u064B\u0627\u061B \u0631\u0627\u062C\u0639 \u0643\u062A\u0627\u0628\u0643 \u0639\u0646\u062F \u0627\u0644\u0634\u0643.",
        "Simplified template from student notes \u2014 not a verified reference; check your textbook when in doubt."
      )
    });
  }
  function exportJSON(map) {
    return JSON.stringify({
      app: "APEX27",
      kind: "apex-mindmap",
      schemaVersion: SCHEMA,
      exportedAt: nowISO(),
      map
    }, null, 1);
  }
  function validateNode(n, depth, counter, seenIds) {
    if (!n || typeof n !== "object" || Array.isArray(n)) throw new Error(L("\u0639\u0642\u062F\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0641\u064A \u0627\u0644\u0645\u0644\u0641", "Invalid node in file"));
    if (depth > MAX_DEPTH) throw new Error(L("\u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0623\u0639\u0645\u0642 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (12)", "Map deeper than the limit (12)"));
    counter.n++;
    if (counter.n > MAX_NODES) throw new Error(L("\u0639\u062F\u062F \u0627\u0644\u0639\u0642\u062F \u0623\u0643\u0628\u0631 \u0645\u0646 \u0627\u0644\u062D\u062F \u0627\u0644\u0645\u0633\u0645\u0648\u062D (2000)", "More nodes than the limit (2000)"));
    if (typeof n.text !== "string" || !n.text.trim())
      throw new Error(L("\u0639\u0642\u062F\u0629 \u0628\u0644\u0627 \u0646\u0635 \u0641\u064A \u0627\u0644\u0645\u0644\u0641 \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0648\u062E\u0631\u0627\u0626\u0637\u0643 \u0644\u0645 \u062A\u064F\u0645\u0633", "Node without text \u2014 import rejected, your maps untouched"));
    if (n.children != null && !Array.isArray(n.children))
      throw new Error(L("\u0628\u0646\u064A\u0629 \u0623\u0628\u0646\u0627\u0621 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0641\u064A \u0627\u0644\u0645\u0644\u0641 \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Invalid children structure \u2014 import rejected"));
    if (typeof n.id === "string" && n.id && seenIds[n.id])
      throw new Error(L("\u0645\u0639\u0631\u0651\u0641 \u0639\u0642\u062F\u0629 \u0645\u0643\u0631\u0631 \u0641\u064A \u0627\u0644\u0645\u0644\u0641 (" + n.id.slice(0, 40) + ") \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0648\u062E\u0631\u0627\u0626\u0637\u0643 \u0644\u0645 \u062A\u064F\u0645\u0633", "Duplicate node id in file \u2014 import rejected, your maps untouched"));
    var out = createNode(n.text);
    if (typeof n.id === "string" && n.id) {
      out.id = n.id.slice(0, 80);
      seenIds[out.id] = 1;
    }
    if (typeof n.desc === "string" && n.desc) out.desc = n.desc.slice(0, 1e3);
    if (typeof n.relSource === "string" && n.relSource) out.relSource = n.relSource.slice(0, 300);
    if (REL_STATUSES.indexOf(n.relStatus) >= 0) out.relStatus = n.relStatus;
    if (typeof n.relNote === "string" && n.relNote) out.relNote = n.relNote.slice(0, 500);
    if (RELATIONS.indexOf(n.relation) >= 0) out.relation = n.relation;
    else if (typeof n.relation === "string" && n.relation) {
      out.relation = "Custom";
      out.relationCustom = n.relation.slice(0, 80);
    }
    if (typeof n.color === "string" && /^#[0-9a-fA-F]{6}$/.test(n.color)) out.color = n.color;
    if (typeof n.relationCustom === "string" && n.relationCustom) out.relationCustom = n.relationCustom.slice(0, 80);
    if (n.collapsed) out.collapsed = true;
    if (n.fj != null && !(typeof n.fj === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(n.fj)))
      throw new Error(L("\u0645\u0639\u0631\u0651\u0641 \u0628\u0646\u064A\u0629 3D \u0641\u0627\u0633\u062F \u0641\u064A \u0627\u0644\u0645\u0644\u0641 \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0648\u062E\u0631\u0627\u0626\u0637\u0643 \u0644\u0645 \u062A\u064F\u0645\u0633", "Corrupt 3D structure id \u2014 import rejected, your maps untouched"));
    if (typeof n.fj === "string" && n.fj) {
      out.fj = n.fj;
      out.en = typeof n.en === "string" ? n.en.slice(0, MAX_TEXT) : out.text;
      if (typeof n.side === "string") out.side = n.side.slice(0, 20);
      if (typeof n.sys === "string") out.sys = n.sys.slice(0, 40);
      out.linkSource = typeof n.linkSource === "string" ? n.linkSource.slice(0, 120) : LINK_SOURCE;
      out.modelVersion = typeof n.modelVersion === "string" ? n.modelVersion.slice(0, 60) : MODEL_VERSION;
      out.linkStatus = n.linkStatus === "unavailable" ? "unavailable" : "linked";
    }
    var kids = Array.isArray(n.children) ? n.children : [];
    out.children = kids.map(function(c) {
      return validateNode(c, depth + 1, counter, seenIds);
    });
    return out;
  }
  function importJSON(text) {
    if (typeof text !== "string") throw new Error(L("\u0645\u0644\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D", "Invalid file"));
    if (text.length > MAX_IMPORT_BYTES) throw new Error(L("\u0627\u0644\u0645\u0644\u0641 \u0623\u0643\u0628\u0631 \u0645\u0646 2MB \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "File larger than 2MB \u2014 import rejected"));
    var doc;
    try {
      doc = JSON.parse(text);
    } catch (e) {
      throw new Error(L("\u0627\u0644\u0645\u0644\u0641 \u0644\u064A\u0633 JSON \u0635\u0627\u0644\u062D\u064B\u0627 \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0648\u062E\u0631\u0627\u0626\u0637\u0643 \u0644\u0645 \u062A\u064F\u0645\u0633", "Not valid JSON \u2014 import rejected, your maps untouched"));
    }
    var m = doc && doc.kind === "apex-mindmap" ? doc.map : doc;
    if (!m || typeof m !== "object" || !m.root) throw new Error(L("\u0647\u0630\u0627 \u0644\u064A\u0633 \u0645\u0644\u0641 \u062E\u0631\u064A\u0637\u0629 APEX \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Not an APEX mind-map file \u2014 import rejected"));
    if (doc.schemaVersion != null && (!isFinite(+doc.schemaVersion) || +doc.schemaVersion < 1))
      throw new Error(L("\u0625\u0635\u062F\u0627\u0631 \u0645\u062E\u0637\u0637 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u2014 \u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0648\u062E\u0631\u0627\u0626\u0637\u0643 \u0644\u0645 \u062A\u064F\u0645\u0633", "Invalid schema version \u2014 import rejected, your maps untouched"));
    if (doc.schemaVersion != null && +doc.schemaVersion > SCHEMA)
      throw new Error(L("\u0625\u0635\u062F\u0627\u0631 \u0645\u062E\u0637\u0637 \u0623\u062D\u062F\u062B \u0645\u0646 \u0627\u0644\u0645\u062F\u0639\u0648\u0645 \u2014 \u062D\u062F\u0651\u062B \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0623\u0648\u0644\u064B\u0627", "Schema newer than supported \u2014 update the app first"));
    var counter = { n: 0 };
    var root = validateNode(m.root, 0, counter, {});
    var map = createMap(typeof m.title === "string" ? m.title : "", root, {
      id: typeof m.id === "string" && m.id ? m.id.slice(0, 80) : void 0,
      source: typeof m.source === "string" ? m.source.slice(0, 300) : "",
      objective: typeof m.objective === "string" ? m.objective.slice(0, 300) : "",
      note: typeof m.note === "string" ? m.note.slice(0, 500) : "",
      viewport: m.viewport && isFinite(+m.viewport.cx) && isFinite(+m.viewport.cy) && isFinite(+m.viewport.scale) && +m.viewport.scale >= 0.08 && +m.viewport.scale <= 3 ? { cx: +m.viewport.cx, cy: +m.viewport.cy, scale: +m.viewport.scale } : null,
      changeLog: Array.isArray(m.changeLog) ? m.changeLog.slice(-100).filter(function(c) {
        return c && typeof c === "object";
      }).map(function(c) {
        return {
          at: String(c.at || "").slice(0, 40),
          nodeId: String(c.nodeId || "").slice(0, 80),
          field: String(c.field || "").slice(0, 40),
          from: String(c.from || "").slice(0, 200),
          to: String(c.to || "").slice(0, 200),
          source: String(c.source || "").slice(0, 300)
        };
      }) : []
    });
    return map;
  }
  var COL_W = 246, ROW_H = 56;
  function nodeW(text, isRoot) {
    var w = 64 + String(text || "").length * 7.6;
    return Math.max(isRoot ? 160 : 104, Math.min(isRoot ? 280 : 232, w));
  }
  function leafCount(n, memo) {
    if (memo && memo.has(n.id)) return memo.get(n.id);
    var v = n.collapsed || !n.children.length ? 1 : n.children.reduce(function(s, c) {
      return s + leafCount(c, memo);
    }, 0);
    if (memo) memo.set(n.id, v);
    return v;
  }
  function layout(root) {
    var pos = /* @__PURE__ */ new Map(), edges = [];
    var rootW = nodeW(root.text, true), rootH = 54;
    pos.set(root.id, { x: 0, y: 0, w: rootW, h: rootH, depth: 0, side: 0, color: "#172554", node: root });
    var memo = /* @__PURE__ */ new Map();
    var sides = { "1": [], "-1": [] }, load = { "1": 0, "-1": 0 };
    root.children.forEach(function(c) {
      var s = load["1"] <= load["-1"] ? 1 : -1;
      sides[String(s)].push(c);
      load[String(s)] += leafCount(c, memo);
    });
    [1, -1].forEach(function(side) {
      var kids = sides[String(side)];
      if (!kids.length) return;
      var total = kids.reduce(function(s, c) {
        return s + leafCount(c, memo);
      }, 0);
      var cursor = -(total * ROW_H) / 2;
      kids.forEach(function(c, i) {
        var color = c.color || COLORS[root.children.indexOf(c) % COLORS.length];
        cursor = place(c, 1, side, cursor, color, root);
      });
    });
    function place(node, depth, side, top, color, parent) {
      var w = nodeW(node.text, false), h = 42;
      var x = side * (rootW / 2 + 34 + (depth - 1) * COL_W + w / 2);
      var kids = node.collapsed ? [] : node.children;
      var y;
      if (!kids.length) {
        y = top + ROW_H / 2;
        top += ROW_H;
      } else {
        var childTop = top, firstY = null, lastY = null;
        kids.forEach(function(c) {
          var before = childTop;
          childTop = place(c, depth + 1, side, childTop, c.color || color, node);
          var cy = pos.get(c.id).y;
          if (firstY == null) firstY = cy;
          lastY = cy;
          void before;
        });
        y = (firstY + lastY) / 2;
        top = childTop;
      }
      pos.set(node.id, { x, y, w, h, depth, side, color: node.color || color, node });
      edges.push({ from: parent.id, to: node.id, color: node.color || color, relation: node.relation || "", relationCustom: node.relationCustom || "" });
      return top;
    }
    [1, -1].forEach(function(side) {
      var d1 = sides[String(side)].map(function(c) {
        return pos.get(c.id);
      }).filter(Boolean);
      if (d1.length < 2) return;
      var ys = d1.map(function(p) {
        return p.y;
      });
      var shift = -(Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
      if (!shift) return;
      pos.forEach(function(p) {
        if (p.side === side) p.y += shift;
      });
    });
    var minX = -rootW / 2, maxX = rootW / 2, minY = -rootH / 2, maxY = rootH / 2;
    pos.forEach(function(p) {
      minX = Math.min(minX, p.x - p.w / 2);
      maxX = Math.max(maxX, p.x + p.w / 2);
      minY = Math.min(minY, p.y - p.h / 2);
      maxY = Math.max(maxY, p.y + p.h / 2);
    });
    return { pos, edges, bbox: { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY } };
  }
  function edgePath(a, b) {
    var x1 = a.x + (b.x >= a.x ? a.w / 2 : -a.w / 2), y1 = a.y;
    var x2 = b.x + (b.x >= a.x ? -b.w / 2 : b.w / 2), y2 = b.y;
    var mx = (x1 + x2) / 2;
    return "M" + x1 + " " + y1 + " C" + mx + " " + y1 + "," + mx + " " + y2 + "," + x2 + " " + y2;
  }
  function exportSVG(map) {
    var lay = layout(map.root), pad = 30;
    var W = Math.ceil(lay.bbox.w + pad * 2), H = Math.ceil(lay.bbox.h + pad * 2);
    var ox = -lay.bbox.minX + pad, oy = -lay.bbox.minY + pad;
    var s = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" font-family="system-ui,sans-serif">',
      '<rect width="100%" height="100%" fill="#ffffff"/>',
      "<title>" + esc(map.title) + "</title>"
    ];
    lay.edges.forEach(function(e) {
      var a = lay.pos.get(e.from), b = lay.pos.get(e.to);
      s.push('<path d="' + edgePath({ x: a.x + ox, y: a.y + oy, w: a.w }, { x: b.x + ox, y: b.y + oy, w: b.w }) + '" fill="none" stroke="' + e.color + '" stroke-width="2.5"/>');
    });
    lay.pos.forEach(function(p) {
      var isRoot = p.depth === 0;
      var meta = [
        p.node.relation ? p.node.relation + (p.node.relationCustom ? ": " + p.node.relationCustom : "") : "",
        relStatusOf(p.node) === "unverified" ? "unverified" : "",
        p.node.relSource || "",
        p.node.desc || "",
        p.node.fj || ""
      ].filter(Boolean).join(" \xB7 ");
      s.push("<g>" + (meta ? "<title>" + esc(p.node.text + " \u2014 " + meta) + "</title>" : ""));
      s.push('<rect x="' + (p.x + ox - p.w / 2) + '" y="' + (p.y + oy - p.h / 2) + '" width="' + p.w + '" height="' + p.h + '" rx="' + p.h / 2 + '" fill="' + (isRoot ? "#172554" : "#ffffff") + '" stroke="' + p.color + '" stroke-width="2"/>');
      s.push('<text x="' + (p.x + ox) + '" y="' + (p.y + oy + 5) + '" text-anchor="middle" font-size="' + (isRoot ? 16 : 13) + '" font-weight="' + (isRoot ? "700" : "600") + '" fill="' + (isRoot ? "#ffffff" : "#111827") + '">' + esc(p.node.text + (relStatusOf(p.node) === "unverified" ? " \u26A0" : "")) + "</text></g>");
    });
    s.push("</svg>");
    return s.join("\n");
  }
  function exportPNG(map) {
    return new Promise(function(resolve, reject) {
      var svg = exportSVG(map);
      var img = new Image();
      img.onload = function() {
        try {
          var c = el("canvas");
          var scale = Math.min(2, 2400 / Math.max(1, img.width));
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          var g = c.getContext("2d");
          g.fillStyle = "#ffffff";
          g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(img.src);
          c.toBlob(function(b) {
            b ? resolve(b) : reject(new Error("PNG export failed"));
          }, "image/png");
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = function() {
        reject(new Error("PNG export failed"));
      };
      img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    });
  }
  var dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function(resolve, reject) {
      var req = indexedDB.open("apex-mindmaps", 1);
      req.onupgradeneeded = function() {
        var db = req.result;
        if (!db.objectStoreNames.contains("maps")) db.createObjectStore("maps", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "k" });
      };
      req.onsuccess = function() {
        resolve(req.result);
      };
      req.onerror = function() {
        dbPromise = null;
        reject(req.error);
      };
    });
    return dbPromise;
  }
  function tx(store, mode, fn) {
    return openDB().then(function(db) {
      return new Promise(function(resolve, reject) {
        var t = db.transaction(store, mode);
        var req = fn(t.objectStore(store));
        t.oncomplete = function() {
          resolve(req && req.result);
        };
        t.onerror = function() {
          reject(t.error);
        };
        t.onabort = function() {
          reject(t.error || new Error("tx aborted"));
        };
      });
    });
  }
  var idbGet = function(store, key) {
    return tx(store, "readonly", function(s) {
      return s.get(key);
    });
  };
  var idbAll = function(store) {
    return tx(store, "readonly", function(s) {
      return s.getAll();
    });
  };
  var idbPut = function(store, val) {
    return tx(store, "readwrite", function(s) {
      return s.put(val);
    });
  };
  var idbDel = function(store, key) {
    return tx(store, "readwrite", function(s) {
      return s.delete(key);
    });
  };
  var recovered = false;
  function recoverJournal() {
    if (recovered) return Promise.resolve(0);
    recovered = true;
    return idbAll("meta").then(function(rows) {
      var pending = (rows || []).filter(function(r) {
        return r.k && r.k.indexOf("journal:") === 0 && r.pending;
      });
      var chain = Promise.resolve();
      pending.forEach(function(r) {
        chain = chain.then(function() {
          return idbGet("maps", r.pending.id).then(function(cur) {
            if (!cur || String(r.pending.updatedAt) >= String(cur.updatedAt)) return idbPut("maps", r.pending);
          }).then(function() {
            return idbDel("meta", r.k);
          });
        });
      });
      return chain.then(function() {
        return idbPut("meta", { k: "schemaVersion", v: SCHEMA }).then(function() {
          return pending.length;
        });
      });
    }).catch(function() {
      return 0;
    });
  }
  function saveMap(map) {
    map.updatedAt = nowISO();
    var snapshot = JSON.parse(JSON.stringify(map));
    return idbPut("meta", { k: "journal:" + map.id, pending: snapshot, at: nowISO() }).then(function() {
      return idbPut("maps", snapshot);
    }).then(function() {
      return idbDel("meta", "journal:" + map.id);
    }).then(function() {
      try {
        localStorage.setItem("apex.mindmap.last", map.id);
      } catch (e) {
      }
      return map;
    });
  }
  function listMaps() {
    return recoverJournal().then(function() {
      return idbAll("maps");
    }).then(function(rows) {
      return (rows || []).sort(function(a, b) {
        return String(b.updatedAt).localeCompare(String(a.updatedAt));
      });
    });
  }
  function getMap(id) {
    return recoverJournal().then(function() {
      return idbGet("maps", id);
    });
  }
  function deleteMap(id) {
    return idbDel("maps", id).then(function() {
      return idbDel("meta", "journal:" + id);
    });
  }
  var INDEX = null, indexPromise = null, byFj = /* @__PURE__ */ new Map();
  function loadIndex() {
    if (INDEX) return Promise.resolve(INDEX);
    if (indexPromise) return indexPromise;
    indexPromise = (async function() {
      var txt = null;
      try {
        var r = await fetch(INDEX_URL);
        if (r.ok) txt = await r.text();
      } catch (e) {
      }
      if (!txt) {
        try {
          var c = await caches.open(ANATOMY_CACHE);
          var hit = await c.match(INDEX_URL);
          if (hit) txt = await hit.text();
        } catch (e) {
        }
      }
      if (!txt) throw new Error(L("\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0641\u0647\u0631\u0633 \u0627\u0644\u0628\u0646\u0649 \u2014 \u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629", "Could not load the structure index"));
      var doc = JSON.parse(txt);
      INDEX = doc.items.map(function(it) {
        return { fj: it[0], en: it[1], ar: it[2], side: it[3], sys: it[4], pack: doc.packs[it[5]] };
      });
      byFj = new Map(INDEX.map(function(x) {
        return [x.fj, x];
      }));
      try {
        var c2 = await caches.open(ANATOMY_CACHE);
        await c2.put(INDEX_URL, new Response(txt));
      } catch (e) {
      }
      return INDEX;
    })();
    indexPromise.catch(function() {
      indexPromise = null;
    });
    return indexPromise;
  }
  var norm = function(s) {
    return String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[إأآ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").trim();
  };
  function searchIndex(q, limit) {
    if (!INDEX) return [];
    q = norm(q);
    if (!q) return INDEX.slice(0, limit || 40);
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
      if (ok) out.push({ x, s: score + (norm(x.en).indexOf(q) === 0 ? 60 : 0) + (norm(x.en) === q ? 200 : 0) });
    }
    out.sort(function(a, b) {
      return b.s - a.s || a.x.en.localeCompare(b.x.en);
    });
    return out.slice(0, limit || 40).map(function(o) {
      return o.x;
    });
  }
  function searchStructures(q, limit) {
    return loadIndex().then(function() {
      return searchIndex(q, limit);
    });
  }
  function refreshLinkStatus(map) {
    if (!INDEX) return 0;
    var changed = 0;
    walk(map.root, function(n) {
      if (!n.fj) return;
      var st = byFj.has(n.fj) ? "linked" : "unavailable";
      if (n.linkStatus !== st) {
        n.linkStatus = st;
        changed++;
      }
    });
    return changed;
  }
  function summon3D(node) {
    if (!node || !node.fj) return false;
    if (window.ApexAnatomyOverlay && window.ApexAnatomyOverlay.summon) {
      window.ApexAnatomyOverlay.summon(node.fj);
      return true;
    }
    window.dispatchEvent(new CustomEvent("apex:summon-anatomy", { detail: { fj: node.fj } }));
    return true;
  }
  function injectCSS() {
    if (document.getElementById("amm-css")) return;
    var s = el("style");
    s.id = "amm-css";
    s.textContent = [
      ".amm{--amm-surface:var(--ds-surface,var(--surface,#fff));--amm-raised:var(--ds-surface-raised,var(--surface,#fff));--amm-text:var(--text,#111827);--amm-muted:var(--muted,#6b7280);--amm-border:var(--ds-border,var(--border,#e5e7eb));--amm-accent:var(--ds-primary,var(--accent,#6d28d9));color:var(--amm-text)}",
      ".amm [hidden]{display:none!important}",
      ".amm,.amm *{box-sizing:border-box}",
      ".amm{max-width:100%}",
      ".amm-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}",
      ".amm-head h1{font-size:1.35rem;margin:0}",
      ".amm-sub{color:var(--amm-muted);font-size:.85rem;width:100%}",
      ".amm-btn{min-height:44px;padding:8px 14px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;font-weight:700;cursor:pointer}",
      ".amm-btn.primary{background:var(--amm-accent);color:#fff;border-color:transparent}",
      ".amm-btn.danger{color:#dc2626}",
      ".amm-btn:disabled{opacity:.5}",
      ".amm-cards{display:grid;gap:10px}",
      ".amm-card{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--amm-border);border-radius:16px;background:var(--amm-surface)}",
      ".amm-card-main{flex:1;min-width:0;text-align:start;background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:6px;min-height:44px}",
      ".amm-card-main b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".amm-card-main small{color:var(--amm-muted)}",
      ".amm-icon-btn{min-width:44px;min-height:44px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font-size:1rem;cursor:pointer}",
      ".amm-sec{font-weight:800;margin:18px 0 8px}",
      ".amm-empty{color:var(--amm-muted);padding:14px;border:1px dashed var(--amm-border);border-radius:16px;text-align:center}",
      ".amm-bar{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;margin-bottom:6px}",
      ".amm-tools{display:flex;align-items:center;gap:6px;overflow-x:auto;margin-bottom:6px;padding-bottom:2px;scrollbar-width:none}",
      ".amm-tools .amm-icon-btn{flex:none}",
      ".amm-bar .amm-title{font-weight:800;font-size:1.05rem;flex:1;min-width:84px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".amm-save{font-size:.72rem;color:var(--amm-muted);min-width:58px;text-align:center}",
      ".amm-canvas{position:relative;height:min(56dvh,560px);min-height:330px;width:100%;overflow:hidden;border:1px solid var(--amm-border);border-radius:16px;background:var(--amm-surface);touch-action:none}",
      "@media(max-width:900px){.amm-canvas{height:min(54dvh,520px)}}",
      ".amm-hint{font-size:.78rem;color:var(--amm-muted);margin:0 0 6px;min-height:1.1em}",
      ".amm-world{position:absolute;inset:0;transform-origin:0 0}",
      ".amm-world svg{position:absolute;inset:0;overflow:visible;pointer-events:none}",
      ".amm-node{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;gap:4px;padding:6px 9px;border-radius:999px;border:2px solid;background:var(--amm-raised);color:var(--amm-text);font:inherit;font-size:.86rem;font-weight:600;cursor:pointer;min-height:44px;text-align:center;max-width:280px;overflow-wrap:anywhere;line-height:1.25;box-shadow:0 1px 4px rgba(0,0,0,.12)}",
      ".amm-node.root{background:#172554;color:#fff;font-weight:800;font-size:1rem}",
      ".amm-node.sel{outline:3px solid var(--amm-accent);outline-offset:2px}",
      ".amm-node.hit{outline:3px solid #e8a100;outline-offset:2px}",
      ".amm-node .amm-badge{font-size:.6rem;font-weight:800;border-radius:99px;padding:1px 4px;background:var(--amm-accent);color:#fff;flex:none}",
      ".amm-node .amm-badge.unavail{background:#dc2626}",
      ".amm-node .amm-plus{font-size:.7rem;color:var(--amm-muted);flex:none}",
      ".amm-node.dot{padding:0;border-radius:50%;min-height:0;box-shadow:none}",
      ".amm-node .amm-badge.warn{background:#b45309}",
      ".amm-panel{margin-top:10px;border:1px solid var(--amm-border);border-radius:16px;background:var(--amm-surface);padding:12px;box-shadow:0 4px 18px rgba(0,0,0,.10)}",
      ".amm-panel h3{margin:0 0 4px;font-size:1rem;word-break:break-word}",
      ".amm-meta{color:var(--amm-muted);font-size:.8rem;margin-bottom:10px;line-height:1.7}",
      ".amm-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}",
      ".amm-actions .amm-btn{min-height:44px;padding:6px 12px}",
      ".amm-swatches{display:flex;gap:6px;flex-wrap:wrap}",
      ".amm-swatch{width:44px;height:44px;border-radius:50%;border:2px solid var(--amm-border);cursor:pointer}",
      ".amm-swatch.on{outline:3px solid var(--amm-accent);outline-offset:2px}",
      ".amm-input,.amm-select,.amm-textarea{min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;width:100%}",
      ".amm-textarea{min-height:64px;resize:vertical}",
      ".amm-input,.amm-select{min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;width:100%}",
      ".amm-field{margin-bottom:10px}.amm-field label{display:block;font-weight:700;font-size:.85rem;margin-bottom:4px}",
      ".amm-results{display:grid;gap:6px;max-height:240px;overflow:auto;margin-top:6px}",
      ".amm-result{text-align:start;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--amm-border);background:var(--amm-surface);color:var(--amm-text);font:inherit;cursor:pointer}",
      ".amm-result small{color:var(--amm-muted);display:block}",
      ".amm-result.on{border-color:var(--amm-accent);outline:2px solid var(--amm-accent)}",
      ".amm-dialog-back{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:90;display:flex;align-items:flex-end;justify-content:center}",
      "@media(min-width:700px){.amm-dialog-back{align-items:center}}",
      ".amm-dialog{background:var(--amm-surface);color:var(--amm-text);width:min(560px,100%);box-sizing:border-box;max-height:88dvh;overflow:auto;border-radius:20px 20px 0 0;padding:16px}",
      "@media(min-width:700px){.amm-dialog{border-radius:20px}}",
      ".amm-dialog h3{margin:0 0 12px}",
      ".amm-dialog-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}",
      ".amm-err{color:#dc2626;font-weight:700;margin-top:8px}",
      ".amm-note{color:var(--amm-muted);font-size:.8rem;line-height:1.7;margin-top:8px}",
      ".amm-searchrow{display:flex;gap:6px;margin-bottom:8px}.amm-searchrow .amm-input{flex:1}",
      ".amm-path{font-size:.8rem;color:var(--amm-muted);line-height:1.8;word-break:break-word}",
      ".amm-axo-btn{font-weight:800}"
    ].join("\n");
    document.head.append(s);
  }
  function openDialog(title, build) {
    var back = el("div", "amm amm-dialog-back");
    var box = el("div", "amm-dialog");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.append(el("h3", null, title));
    var body = el("div");
    box.append(body);
    back.append(box);
    var close = function() {
      back.remove();
      document.removeEventListener("keydown", onKey);
    };
    var onKey = function(e) {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    back.addEventListener("pointerdown", function(e) {
      if (e.target === back) close();
    });
    document.body.append(back);
    build(body, close);
    var first = box.querySelector("input,select,button");
    if (first) setTimeout(function() {
      try {
        first.focus();
      } catch (e) {
      }
    }, 30);
    return close;
  }
  function dialogActions(body, items) {
    var row = el("div", "amm-dialog-actions");
    items.forEach(function(it) {
      row.append(btn("amm-btn" + (it.kind ? " " + it.kind : ""), it.label, it.onclick));
    });
    body.append(row);
    return row;
  }
  function field(body, labelText, control) {
    var f = el("div", "amm-field");
    f.append(el("label", null, labelText), control);
    body.append(f);
    return control;
  }
  function relationSelect(value) {
    var sel = el("select", "amm-select");
    RELATIONS.forEach(function(r) {
      var o = el("option", null, r);
      o.value = r;
      if (r === value) o.selected = true;
      sel.append(o);
    });
    return sel;
  }
  function anatomyPicker(body, onPick) {
    var wrap = el("div", "amm-field");
    wrap.append(el("label", null, L("\u0627\u0628\u062D\u062B \u0641\u064A \u0628\u0646\u0649 \u0627\u0644\u062A\u0634\u0631\u064A\u062D (\u0627\u062E\u062A\u064A\u0627\u0631\u064A \u2014 \u064A\u0631\u0628\u0637 \u0627\u0644\u0639\u0642\u062F\u0629 \u0628\u0627\u0644\u0645\u062C\u0633\u0645 3D)", "Search anatomy structures (optional \u2014 links node to 3D)")));
    var input = el("input", "amm-input");
    input.type = "search";
    input.placeholder = L("femur / \u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630 / FJ\u2026", "femur / FJ\u2026");
    input.setAttribute("aria-label", L("\u0628\u062D\u062B \u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629", "Search anatomical structure"));
    var results = el("div", "amm-results");
    var picked = null, timer = null;
    wrap.append(input, results);
    body.append(wrap);
    function renderResults(list, msg) {
      results.textContent = "";
      if (msg) {
        results.append(el("div", "amm-note", msg));
        return;
      }
      if (!list.length) {
        results.append(el("div", "amm-note", L("\u0644\u0627 \u0646\u062A\u0627\u0626\u062C", "No results")));
        return;
      }
      list.forEach(function(x) {
        var b = btn("amm-result" + (picked && picked.fj === x.fj ? " on" : ""), "", function() {
          picked = picked && picked.fj === x.fj ? null : x;
          onPick(picked);
          renderResults(list);
        });
        b.append(document.createTextNode(x.en + (x.side ? " \u2014 " + x.side : "")));
        b.append(el("small", null, x.fj + " \xB7 " + x.sys + (x.ar ? " \xB7 " + x.ar : "")));
        results.append(b);
      });
    }
    input.addEventListener("input", function() {
      clearTimeout(timer);
      timer = setTimeout(function() {
        var q = input.value.trim();
        if (!q) {
          results.textContent = "";
          return;
        }
        renderResults([], L("\u062C\u0627\u0631\u064D \u0627\u0644\u0628\u062D\u062B\u2026", "Searching\u2026"));
        searchStructures(q, 30).then(function(list) {
          renderResults(list);
        }).catch(function(e) {
          renderResults([], String(e.message || e));
        });
      }, 160);
    });
    return { clear: function() {
      picked = null;
      input.value = "";
      results.textContent = "";
    } };
  }
  function download(name, blob) {
    var a = el("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 4e3);
  }
  function safeName(s) {
    return String(s || "mindmap").replace(/[^\w\u0600-\u06FF-]+/g, "-").slice(0, 60) || "mindmap";
  }
  var current = null;
  function render(view, ctx) {
    injectCSS();
    view.textContent = "";
    var root = el("div", "amm");
    view.append(root);
    showList(root);
    return function cleanup() {
      if (current && current.flushSave) current.flushSave();
      current = null;
    };
  }
  function showList(root) {
    current = null;
    root.textContent = "";
    var head = el("div", "amm-head");
    head.append(el("h1", null, L("\u062E\u0631\u0627\u0626\u0637 \u0627\u0644\u062A\u0634\u0631\u064A\u062D", "Anatomy Maps")));
    head.append(btn("amm-btn primary", L("\uFF0B \u062E\u0631\u064A\u0637\u0629 \u062C\u062F\u064A\u062F\u0629", "\uFF0B New map"), function() {
      newMapDialog(root);
    }));
    var file = el("input");
    file.type = "file";
    file.accept = ".json,application/json";
    file.hidden = true;
    file.addEventListener("change", function() {
      var f = file.files && file.files[0];
      file.value = "";
      if (f) importFile(root, f);
    });
    head.append(btn("amm-btn", L("\u0627\u0633\u062A\u064A\u0631\u0627\u062F JSON", "Import JSON"), function() {
      file.click();
    }), file);
    head.append(el("div", "amm-sub", L(
      "\u0636\u0639 \u0639\u0638\u0645\u0629 \u0623\u0648 \u0623\u064A \u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629 \u0641\u064A \u0627\u0644\u0645\u0631\u0643\u0632 \u0648\u062A\u0641\u0631\u0651\u0639 \u0645\u0646\u0647\u0627. \u062A\u064F\u062D\u0641\u0638 \u062E\u0631\u0627\u0626\u0637\u0643 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0648\u062A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A.",
      "Put a bone or any anatomical structure at the center and branch out. Maps are saved on your device and work offline."
    )));
    root.append(head);
    var tpl = templateGermLayers();
    root.append(el("div", "amm-sec", L("\u0642\u0648\u0627\u0644\u0628 \u062C\u0627\u0647\u0632\u0629", "Templates")));
    var tplCard = el("div", "amm-card");
    var tplMain = btn("amm-card-main", "", function() {
      openTemplate(root, false);
    });
    tplMain.append(el("b", null, tpl.title));
    tplMain.append(el("small", null, countNodes(tpl.root) + " " + L("\u0639\u0642\u062F\u0629", "nodes") + " \xB7 " + tpl.source));
    tplCard.append(tplMain);
    tplCard.append(btn(
      "amm-icon-btn",
      "\u29C9",
      function() {
        openTemplate(root, true);
      },
      L("\u0646\u0633\u062E\u0629 \u062C\u062F\u064A\u062F\u0629 \u0645\u0646 \u0627\u0644\u0642\u0627\u0644\u0628", "Fresh copy of template")
    ));
    root.append(tplCard);
    root.append(el("div", "amm-note", tpl.note));
    root.append(el("div", "amm-sec", L("\u062E\u0631\u0627\u0626\u0637\u064A", "My maps")));
    var listBox = el("div", "amm-cards");
    listBox.append(el("div", "amm-empty", L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026")));
    root.append(listBox);
    listMaps().then(function(maps) {
      listBox.textContent = "";
      if (!maps.length) {
        listBox.append(el("div", "amm-empty", L("\u0644\u0627 \u062E\u0631\u0627\u0626\u0637 \u0628\u0639\u062F \u2014 \u0623\u0646\u0634\u0626 \u0623\u0648\u0644 \u062E\u0631\u064A\u0637\u0629 \u0623\u0648 \u0627\u0641\u062A\u062D \u0627\u0644\u0642\u0627\u0644\u0628.", "No maps yet \u2014 create your first map or open the template.")));
        return;
      }
      maps.forEach(function(m) {
        var card = el("div", "amm-card");
        var main = btn("amm-card-main", "", function() {
          openEditor(root, m.id);
        });
        main.append(el("b", null, m.title));
        var when = m.updatedAt ? new Date(m.updatedAt).toLocaleString(ar() ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" }) : "";
        main.append(el("small", null, countNodes(m.root) + " " + L("\u0639\u0642\u062F\u0629", "nodes") + (when ? " \xB7 " + when : "")));
        card.append(main);
        card.append(btn("amm-icon-btn", "\u270E", function() {
          renameDialog(root, m);
        }, L("\u0625\u0639\u0627\u062F\u0629 \u062A\u0633\u0645\u064A\u0629", "Rename")));
        card.append(btn("amm-icon-btn", "\u2B07", function() {
          download(safeName(m.title) + ".json", new Blob([exportJSON(m)], { type: "application/json" }));
        }, L("\u062A\u0635\u062F\u064A\u0631 JSON", "Export JSON")));
        card.append(btn("amm-icon-btn", "\u{1F5D1}", function() {
          openDialog(L("\u062D\u0630\u0641 \u0627\u0644\u062E\u0631\u064A\u0637\u0629\u061F", "Delete map?"), function(body, close) {
            body.append(el("p", null, L("\u0633\u064A\u064F\u062D\u0630\u0641 \xAB", "\u201C") + m.title + L("\xBB \u0646\u0647\u0627\u0626\u064A\u064B\u0627 \u0645\u0646 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632.", "\u201D will be permanently deleted from this device.")));
            dialogActions(body, [
              { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
              { label: L("\u062D\u0630\u0641", "Delete"), kind: "danger", onclick: function() {
                deleteMap(m.id).then(function() {
                  close();
                  showList(root);
                });
              } }
            ]);
          });
        }, L("\u062D\u0630\u0641", "Delete")));
        listBox.append(card);
      });
    }).catch(function(e) {
      listBox.textContent = "";
      listBox.append(el("div", "amm-err", L("\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u062E\u0631\u0627\u0626\u0637: ", "Could not open maps database: ") + (e.message || e)));
    });
  }
  function renameDialog(root, m) {
    openDialog(L("\u0625\u0639\u0627\u062F\u0629 \u062A\u0633\u0645\u064A\u0629", "Rename"), function(body, close) {
      var input = field(body, L("\u0627\u0633\u0645 \u0627\u0644\u062E\u0631\u064A\u0637\u0629", "Map name"), el("input", "amm-input"));
      input.value = m.title;
      dialogActions(body, [
        { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
        { label: L("\u062D\u0641\u0638", "Save"), kind: "primary", onclick: function() {
          var v = input.value.trim();
          if (!v) return;
          m.title = v.slice(0, 200);
          saveMap(m).then(function() {
            close();
            showList(root);
          });
        } }
      ]);
    });
  }
  function openTemplate(root, fresh) {
    listMaps().then(function(maps) {
      var existing = !fresh && maps.find(function(m) {
        return m.source === templateGermLayers().source;
      });
      if (existing) {
        openEditor(root, existing.id);
        return;
      }
      var tpl = templateGermLayers();
      saveMap(tpl).then(function() {
        openEditor(root, tpl.id);
      });
    });
  }
  function newMapDialog(root) {
    openDialog(L("\u062E\u0631\u064A\u0637\u0629 \u062C\u062F\u064A\u062F\u0629", "New map"), function(body, close) {
      var picked = null;
      var title = field(body, L("\u0627\u0633\u0645 \u0627\u0644\u062E\u0631\u064A\u0637\u0629", "Map name"), el("input", "amm-input"));
      title.placeholder = L("\u0645\u062B\u0627\u0644: \u0639\u0638\u0627\u0645 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A", "e.g. Lower limb bones");
      var center = field(body, L("\u0646\u0635 \u0627\u0644\u0645\u0631\u0643\u0632 (\u0623\u0648 \u0627\u062E\u062A\u0631 \u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629 \u0623\u0633\u0641\u0644)", "Center text (or pick a structure below)"), el("input", "amm-input"));
      center.placeholder = L("\u0645\u062B\u0627\u0644: Femur", "e.g. Femur");
      anatomyPicker(body, function(x) {
        picked = x;
        if (x) {
          center.value = x.en;
          if (!title.value.trim()) title.value = x.en;
        }
      });
      var err = el("div", "amm-err");
      body.append(err);
      dialogActions(body, [
        { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
        { label: L("\u0625\u0646\u0634\u0627\u0621", "Create"), kind: "primary", onclick: function() {
          var text = center.value.trim();
          if (!text) {
            err.textContent = L("\u0627\u0643\u062A\u0628 \u0646\u0635 \u0627\u0644\u0645\u0631\u0643\u0632 \u0623\u0648 \u0627\u062E\u062A\u0631 \u0628\u0646\u064A\u0629.", "Enter center text or pick a structure.");
            return;
          }
          var node = picked && norm(picked.en) === norm(text) ? createNode(picked.en, { fj: picked.fj, en: picked.en, side: picked.side, sys: picked.sys }) : createNode(text);
          var map = createMap(title.value.trim() || text, node);
          saveMap(map).then(function() {
            close();
            openEditor(root, map.id);
          });
        } }
      ]);
    });
  }
  function importFile(root, f) {
    if (f.size > MAX_IMPORT_BYTES) {
      openDialog(L("\u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Import rejected"), function(body, close) {
        body.append(el("p", "amm-err", L("\u0627\u0644\u0645\u0644\u0641 \u0623\u0643\u0628\u0631 \u0645\u0646 2MB \u2014 \u062E\u0631\u0627\u0626\u0637\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0644\u0645 \u062A\u064F\u0645\u0633.", "File larger than 2MB \u2014 your maps are untouched.")));
        dialogActions(body, [{ label: L("\u062D\u0633\u0646\u064B\u0627", "OK"), kind: "primary", onclick: close }]);
      });
      return;
    }
    f.text().then(function(text) {
      var map;
      try {
        map = importJSON(text);
      } catch (e) {
        openDialog(L("\u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Import rejected"), function(body, close) {
          body.append(el("p", "amm-err", String(e.message || e)));
          dialogActions(body, [{ label: L("\u062D\u0633\u0646\u064B\u0627", "OK"), kind: "primary", onclick: close }]);
        });
        return;
      }
      getMap(map.id).then(function(existing) {
        if (!existing) {
          saveMap(map).then(function() {
            openEditor(root, map.id);
          });
          return;
        }
        openDialog(L("\u062E\u0631\u064A\u0637\u0629 \u0628\u0646\u0641\u0633 \u0627\u0644\u0645\u0639\u0631\u0651\u0641 \u0645\u0648\u062C\u0648\u062F\u0629", "A map with the same ID exists"), function(body, close) {
          body.append(el("p", null, L("\xAB", "\u201C") + existing.title + L(
            "\xBB \u0645\u0648\u062C\u0648\u062F\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643. \u0627\u0644\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0644\u0627 \u064A\u062D\u062F\u062B \u0625\u0644\u0627 \u0628\u062A\u0623\u0643\u064A\u062F\u0643 \u0627\u0644\u0635\u0631\u064A\u062D.",
            "\u201D already exists on your device. Replacement only happens with your explicit confirmation."
          )));
          dialogActions(body, [
            { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
            { label: L("\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0643\u0646\u0633\u062E\u0629 \u062C\u062F\u064A\u062F\u0629", "Import as a new copy"), kind: "primary", onclick: function() {
              map.id = "map-" + uid();
              map.title = (map.title + L(" (\u0646\u0633\u062E\u0629)", " (copy)")).slice(0, 200);
              saveMap(map).then(function() {
                close();
                openEditor(root, map.id);
              });
            } },
            { label: L("\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u0645\u0648\u062C\u0648\u062F\u0629", "Replace existing"), kind: "danger", onclick: function() {
              saveMap(map).then(function() {
                close();
                openEditor(root, map.id);
              });
            } }
          ]);
        });
      });
    }).catch(function(e) {
      openDialog(L("\u0631\u064F\u0641\u0636 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Import rejected"), function(body, close) {
        body.append(el("p", "amm-err", L("\u062A\u0639\u0630\u0651\u0631\u062A \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0644\u0641: ", "Could not read file: ") + (e.message || e)));
        dialogActions(body, [{ label: L("\u062D\u0633\u0646\u064B\u0627", "OK"), kind: "primary", onclick: close }]);
      });
    });
  }
  function openEditor(root, mapId) {
    return getMap(mapId).then(function(map) {
      if (!map) {
        showList(root);
        return null;
      }
      buildEditor(root, map);
      loadIndex().then(function() {
        if (current && current.map.id === map.id && refreshLinkStatus(map) > 0) {
          current.draw();
          current.scheduleSave();
        }
      }).catch(function() {
      });
      return map;
    });
  }
  function buildEditor(root, map) {
    root.textContent = "";
    var st = {
      map,
      selectedId: map.root.id,
      scale: 1,
      tx: 0,
      ty: 0,
      studyDepth: null,
      revealed: /* @__PURE__ */ new Set(),
      hits: /* @__PURE__ */ new Set(),
      saveTimer: null,
      viewportTimer: null,
      lay: null,
      history: [],
      future: [],
      lodBucket: -1,
      userViewport: false
    };
    current = st;
    var bar = el("div", "amm-bar");
    bar.append(btn("amm-icon-btn", "\u2192", function() {
      st.flushSave();
      showList(root);
    }, L("\u0639\u0648\u062F\u0629 \u0644\u0644\u062E\u0631\u0627\u0626\u0637", "Back to maps")));
    var titleEl = el("div", "amm-title", map.title);
    bar.append(titleEl);
    var saveEl = el("div", "amm-save", "");
    saveEl.setAttribute("role", "status");
    bar.append(saveEl);
    var searchBtn = btn("amm-icon-btn", "\u{1F50D}", function() {
      searchRow.hidden = !searchRow.hidden;
      if (!searchRow.hidden) searchInput.focus();
    }, L("\u0628\u062D\u062B \u062F\u0627\u062E\u0644 \u0627\u0644\u062E\u0631\u064A\u0637\u0629", "Search in map"));
    var studyBtn = btn("amm-icon-btn", "\u{1F393}", function() {
      st.studyDepth = st.studyDepth == null ? 1 : null;
      st.revealed.clear();
      studyBtn.setAttribute("aria-pressed", String(st.studyDepth != null));
      studyRow.hidden = st.studyDepth == null;
      draw();
    }, L("\u0648\u0636\u0639 \u0627\u0644\u062F\u0631\u0627\u0633\u0629: \u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0646\u0635\u0648\u0635 \u0644\u0644\u0627\u0633\u062A\u0631\u062C\u0627\u0639", "Study mode: hide labels for recall"));
    studyBtn.setAttribute("aria-pressed", "false");
    bar.append(btn("amm-btn", L("\u062A\u0635\u062F\u064A\u0631", "Export"), exportDialog));
    root.append(bar);
    var tools = el("div", "amm-tools");
    tools.append(searchBtn, studyBtn);
    tools.append(btn("amm-icon-btn", "\u2212", function() {
      zoomBy(0.8);
    }, L("\u062A\u0635\u063A\u064A\u0631", "Zoom out")));
    tools.append(btn("amm-icon-btn", "\uFF0B", function() {
      zoomBy(1.25);
    }, L("\u062A\u0643\u0628\u064A\u0631", "Zoom in")));
    tools.append(btn("amm-icon-btn", "\u26F6", function() {
      fitAll(true);
    }, L("\u0639\u0631\u0636 \u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0643\u0644\u0647\u0627", "Fit whole map")));
    tools.append(btn(
      "amm-icon-btn",
      "\u25CE",
      function() {
        centerOn(st.selectedId, true);
      },
      L("\u062A\u0648\u0633\u064A\u0637 \u0627\u0644\u0639\u0642\u062F\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629", "Center on selected node")
    ));
    var undoBtn = btn("amm-icon-btn", "\u21A9", function() {
      undo();
    }, L("\u062A\u0631\u0627\u062C\u0639", "Undo"));
    var redoBtn = btn("amm-icon-btn", "\u21AA", function() {
      redo();
    }, L("\u0625\u0639\u0627\u062F\u0629", "Redo"));
    undoBtn.disabled = true;
    redoBtn.disabled = true;
    tools.append(undoBtn, redoBtn);
    root.append(tools);
    var searchRow = el("div", "amm-searchrow");
    searchRow.hidden = true;
    var searchInput = el("input", "amm-input");
    searchInput.type = "search";
    searchInput.placeholder = L("\u0627\u0628\u062D\u062B \u0628\u0627\u0633\u0645 \u0627\u0644\u0639\u0642\u062F\u0629 \u0623\u0648 \u0645\u0639\u0631\u0651\u0641\u0647\u0627\u2026", "Search node name or id\u2026");
    var searchResults = el("div", "amm-results");
    searchRow.append(searchInput);
    root.append(searchRow, searchResults);
    searchInput.addEventListener("input", function() {
      var q = norm(searchInput.value);
      searchResults.textContent = "";
      st.hits.clear();
      if (!q) {
        draw();
        return;
      }
      var found = [];
      walk(map.root, function(n, depth, parent, path) {
        if (norm(n.text).indexOf(q) >= 0 || n.id.toLowerCase().indexOf(q) >= 0 || n.fj && n.fj.toLowerCase().indexOf(q) >= 0) {
          found.push({ n, depth, path });
          st.hits.add(n.id);
        }
      });
      found.slice(0, 30).forEach(function(f) {
        var desc = countNodes(f.n) - 1;
        var b = btn("amm-result", "", function() {
          var wasCollapsed = f.path.some(function(p) {
            return p.collapsed;
          });
          f.path.forEach(function(p) {
            p.collapsed = false;
          });
          if (wasCollapsed) {
            draw();
            st.scheduleSave();
          }
          select(f.n.id, true);
        });
        b.append(document.createTextNode(f.n.text));
        b.append(el(
          "small",
          null,
          f.path.map(function(p) {
            return p.text;
          }).concat(f.n.text).join(" \u2190 ") + " \xB7 " + L("\u0623\u0633\u0644\u0627\u0641", "ancestors") + " " + f.path.length + " \xB7 " + L("\u0623\u062D\u0641\u0627\u062F", "descendants") + " " + desc
        ));
        searchResults.append(b);
      });
      if (!found.length) searchResults.append(el("div", "amm-note", L("\u0644\u0627 \u0646\u062A\u0627\u0626\u062C", "No results")));
      draw();
    });
    var studyRow = el("div", "amm-searchrow");
    studyRow.hidden = true;
    studyRow.append(el("span", null, L("\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0646\u0635 \u0628\u0639\u062F \u0639\u0645\u0642:", "Hide labels beyond depth:")));
    var depthSel = el("select", "amm-select");
    depthSel.style.width = "auto";
    [1, 2, 3, 4].forEach(function(d) {
      var o = el("option", null, String(d));
      o.value = d;
      depthSel.append(o);
    });
    depthSel.addEventListener("change", function() {
      st.studyDepth = +depthSel.value;
      st.revealed.clear();
      draw();
    });
    studyRow.append(depthSel);
    studyRow.append(el("span", "amm-note", L("\u0627\u0636\u063A\u0637 \u0639\u0642\u062F\u0629 \u0645\u062E\u0641\u064A\u0629 \u0644\u0625\u0638\u0647\u0627\u0631\u0647\u0627", "Tap a hidden node to reveal it")));
    root.append(studyRow);
    var hintEl = el("div", "amm-hint", "");
    hintEl.setAttribute("role", "status");
    root.append(hintEl);
    var canvas = el("div", "amm-canvas");
    canvas.setAttribute("aria-label", L("\u0644\u0648\u062D\u0629 \u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u2014 \u0627\u0633\u062D\u0628 \u0644\u0644\u062A\u062D\u0631\u064A\u0643 \u0648\u0642\u0631\u0651\u0628 \u0628\u0625\u0635\u0628\u0639\u064A\u0646", "Map canvas \u2014 drag to pan, pinch to zoom"));
    var world = el("div", "amm-world");
    canvas.append(world);
    root.append(canvas);
    var panel = el("div", "amm-panel");
    root.append(panel);
    if (map.source || map.note) {
      root.append(el(
        "div",
        "amm-note",
        (map.source ? L("\u0627\u0644\u0645\u0635\u062F\u0631: ", "Source: ") + map.source + " " : "") + (map.objective ? "\xB7 " + L("\u0627\u0644\u0647\u062F\u0641: ", "Objective: ") + map.objective + " " : "") + (map.note ? "\xB7 " + map.note : "")
      ));
    }
    function labelLimit() {
      if (countNodes(map.root) <= 30) return 99;
      if (st.scale < 0.72) return 1;
      if (st.scale < 1) return 2;
      if (st.scale < 1.35) return 3;
      return 99;
    }
    function applyTransform() {
      world.style.transform = "translate(" + st.tx + "px," + st.ty + "px) scale(" + st.scale + ")";
      var bucket = labelLimit();
      var hint = bucket === 1 ? L(
        "\u0646\u0638\u0631\u0629 \u0639\u0627\u0645\u0629 \u2014 \u0627\u0636\u063A\u0637 \u0641\u0631\u0639\u064B\u0627 \u0644\u0644\u062A\u0642\u0631\u064A\u0628 \u0625\u0644\u064A\u0647\u060C \u0623\u0648 \u26F6 \u0644\u0639\u0631\u0636 \u0627\u0644\u0643\u0644\u060C \u0623\u0648 \u25CE \u0644\u062A\u0648\u0633\u064A\u0637 \u0627\u0644\u0645\u062D\u062F\u062F\u0629",
        "Overview \u2014 tap a branch to zoom in, \u26F6 fits all, \u25CE centers the selection"
      ) : "";
      if (hintEl.textContent !== hint) hintEl.textContent = hint;
      if (st.lay && bucket !== st.lodBucket) {
        st.lodBucket = bucket;
        requestAnimationFrame(function() {
          if (current === st) draw();
        });
      }
    }
    function captureViewport() {
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      map.viewport = { cx: (cw / 2 - st.tx) / st.scale, cy: (ch / 2 - st.ty) / st.scale, scale: st.scale };
    }
    function scheduleViewportSave() {
      st.userViewport = true;
      captureViewport();
      clearTimeout(st.viewportTimer);
      st.viewportTimer = setTimeout(function() {
        st.flushSave();
      }, 700);
    }
    function fitBox(box, maxScale, save) {
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      var sc = Math.min(cw / Math.max(1, box.w), ch / Math.max(1, box.h)) * 0.92;
      st.scale = Math.max(0.08, Math.min(maxScale || 1.6, sc));
      st.tx = cw / 2 - box.cx * st.scale;
      st.ty = ch / 2 - box.cy * st.scale;
      applyTransform();
      if (save) scheduleViewportSave();
    }
    function fitAll(save) {
      if (!st.lay) return;
      var b = st.lay.bbox;
      fitBox({ w: b.w, h: b.h, cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2 }, 1.6, save);
    }
    function overviewFit() {
      if (!st.lay) return;
      if (countNodes(map.root) <= 30) {
        fitAll(false);
        return;
      }
      var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      st.lay.pos.forEach(function(p) {
        if (p.depth > 1) return;
        minX = Math.min(minX, p.x - p.w / 2);
        maxX = Math.max(maxX, p.x + p.w / 2);
        minY = Math.min(minY, p.y - p.h / 2);
        maxY = Math.max(maxY, p.y + p.h / 2);
      });
      fitBox({ w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 }, 1.1, false);
    }
    function restoreViewport() {
      var v = map.viewport;
      if (!v || !isFinite(v.cx) || !isFinite(v.cy) || !isFinite(v.scale)) return false;
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      st.scale = Math.max(0.08, Math.min(3, v.scale));
      st.tx = cw / 2 - v.cx * st.scale;
      st.ty = ch / 2 - v.cy * st.scale;
      st.userViewport = true;
      applyTransform();
      return true;
    }
    function zoomBy(f, px, py) {
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      px = px == null ? cw / 2 : px;
      py = py == null ? ch / 2 : py;
      var ns = Math.max(0.08, Math.min(3, st.scale * f));
      st.tx = px - (px - st.tx) * (ns / st.scale);
      st.ty = py - (py - st.ty) * (ns / st.scale);
      st.scale = ns;
      applyTransform();
      scheduleViewportSave();
    }
    function centerOn(id, save, targetScale) {
      var p = st.lay && st.lay.pos.get(id);
      if (!p) return;
      var cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 420;
      st.scale = targetScale || Math.max(0.95, Math.min(1.25, st.scale));
      st.tx = cw / 2 - p.x * st.scale;
      st.ty = ch / 2 - p.y * st.scale;
      applyTransform();
      if (save) scheduleViewportSave();
    }
    function panTo(id) {
      centerOn(id, false);
    }
    function draw() {
      st.lay = layout(map.root);
      world.textContent = "";
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("width", "10");
      svg.setAttribute("height", "10");
      st.lay.edges.forEach(function(e) {
        var a = st.lay.pos.get(e.from), b = st.lay.pos.get(e.to);
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", edgePath(a, b));
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", e.color);
        path.setAttribute("stroke-width", "2.5");
        path.setAttribute("stroke-linecap", "round");
        svg.append(path);
      });
      world.append(svg);
      var limit = labelLimit();
      st.lodBucket = limit;
      st.lay.pos.forEach(function(p) {
        var n = p.node;
        var hidden = st.studyDepth != null && p.depth > st.studyDepth && !st.revealed.has(n.id);
        var dot = !hidden && p.depth > limit;
        var b = btn("amm-node" + (p.depth === 0 ? " root" : "") + (dot ? " dot" : "") + (n.id === st.selectedId ? " sel" : "") + (st.hits.has(n.id) ? " hit" : ""), "", function() {
          if (hidden) {
            st.revealed.add(n.id);
            select(n.id, false);
            return;
          }
          var wasDot = dot, wasOverview = st.scale < 0.72 && p.depth <= 1 && n.children.length;
          select(n.id, false);
          if (wasDot || wasOverview) centerOn(n.id, true, 1);
        });
        b.style.left = p.x + "px";
        b.style.top = p.y + "px";
        b.style.borderColor = p.color;
        b.dataset.nodeId = n.id;
        b.setAttribute("aria-label", n.text);
        if (dot) {
          var d = Math.max(14, Math.min(64, 20 / Math.max(0.08, st.scale)));
          b.style.width = d + "px";
          b.style.height = d + "px";
          b.style.minHeight = "0";
          b.style.background = p.color;
          world.append(b);
          return;
        }
        b.style.width = p.w + "px";
        b.style.minHeight = p.h + "px";
        b.append(document.createTextNode(hidden ? "\u2022\u2022\u2022" : n.text));
        if (!hidden && relStatusOf(n) === "unverified") {
          var warn = el("span", "amm-badge warn", "\u26A0");
          warn.title = L("\u0639\u0644\u0627\u0642\u0629 \u063A\u064A\u0631 \u0645\u0648\u062B\u0651\u0642\u0629", "Unverified relation");
          b.append(warn);
        }
        if (!hidden && n.desc) b.append(el("span", "amm-plus", "\u2261"));
        if (n.fj && !hidden) {
          var badge = el(
            "span",
            "amm-badge" + (n.linkStatus === "unavailable" ? " unavail" : ""),
            n.linkStatus === "unavailable" ? "3D \u2715" : "3D"
          );
          badge.title = n.fj + " \xB7 " + (n.sys || "") + (n.side ? " \xB7 " + n.side : "");
          b.append(badge);
        }
        if (n.collapsed && n.children.length && !hidden)
          b.append(el("span", "amm-plus", "+" + (countNodes(n) - 1)));
        world.append(b);
      });
      applyTransform();
      renderPanel();
    }
    function select(id, pan) {
      st.selectedId = id;
      var els = world.querySelectorAll(".amm-node");
      if (st.lay && els.length === st.lay.pos.size) {
        els.forEach(function(e) {
          e.classList.toggle("sel", e.dataset.nodeId === id);
        });
        renderPanel();
      } else draw();
      if (pan) panTo(id);
    }
    st.draw = draw;
    st.select = select;
    st.fit = fitAll;
    st.fitAll = fitAll;
    st.overviewFit = overviewFit;
    st.centerOn = centerOn;
    st.scheduleSave = function() {
      saveEl.textContent = L("\u062C\u0627\u0631\u064D \u0627\u0644\u062D\u0641\u0638\u2026", "Saving\u2026");
      clearTimeout(st.saveTimer);
      st.saveTimer = setTimeout(function() {
        st.flushSave();
      }, 600);
    };
    st.flushSave = function() {
      clearTimeout(st.saveTimer);
      clearTimeout(st.viewportTimer);
      if (st.userViewport) captureViewport();
      return saveMap(map).then(function() {
        var t = (/* @__PURE__ */ new Date()).toLocaleTimeString(ar() ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" });
        saveEl.textContent = L("\u062D\u064F\u0641\u0638 ", "Saved ") + t;
        if (window.__apexAutosave) {
          try {
            window.__apexAutosave("mindmap");
          } catch (e) {
          }
        }
      }).catch(function(e) {
        saveEl.textContent = L("\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638: ", "Save failed: ") + (e.message || e);
      });
    };
    function snapshot() {
      return { root: JSON.parse(JSON.stringify(map.root)), title: map.title, selectedId: st.selectedId };
    }
    function beginEdit() {
      st.history.push(snapshot());
      if (st.history.length > 60) st.history.shift();
      st.future = [];
      syncHistoryBtns();
    }
    function restore(snap) {
      map.root = snap.root;
      map.title = snap.title;
      st.selectedId = findNode(map.root, snap.selectedId) ? snap.selectedId : map.root.id;
      titleEl.textContent = map.title;
      draw();
      st.scheduleSave();
      syncHistoryBtns();
    }
    function undo() {
      if (!st.history.length) return;
      st.future.push(snapshot());
      restore(st.history.pop());
    }
    function redo() {
      if (!st.future.length) return;
      st.history.push(snapshot());
      restore(st.future.pop());
    }
    function syncHistoryBtns() {
      undoBtn.disabled = !st.history.length;
      redoBtn.disabled = !st.future.length;
    }
    st.beginEdit = beginEdit;
    st.undo = undo;
    st.redo = redo;
    function changed(selectId) {
      titleEl.textContent = map.title;
      if (selectId) st.selectedId = selectId;
      draw();
      syncHistoryBtns();
      st.scheduleSave();
    }
    st.changed = changed;
    function nodeForm(title, initial, onSubmit) {
      openDialog(title, function(body, close) {
        var picked = null;
        var text = field(body, L("\u0646\u0635 \u0627\u0644\u0639\u0642\u062F\u0629", "Node text"), el("input", "amm-input"));
        text.value = initial.text || "";
        var desc = field(body, L("\u0648\u0635\u0641 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Description (optional)"), el("textarea", "amm-textarea"));
        desc.value = initial.desc || "";
        var rel = null, custom = null, relSource = null, relStatus = null, relNote = null;
        if (initial.relation !== null) {
          rel = field(body, L("\u0627\u0644\u0639\u0644\u0627\u0642\u0629 \u0628\u0627\u0644\u0639\u0642\u062F\u0629 \u0627\u0644\u0623\u0645", "Relation to parent"), relationSelect(initial.relation || "Part of"));
          custom = field(body, L("\u0639\u0644\u0627\u0642\u0629 \u0645\u062E\u0635\u0635\u0629 (\u0639\u0646\u062F \u0627\u062E\u062A\u064A\u0627\u0631 Custom)", "Custom relation (when Custom chosen)"), el("input", "amm-input"));
          custom.value = initial.relationCustom || "";
          custom.parentElement.hidden = rel.value !== "Custom";
          rel.addEventListener("change", function() {
            custom.parentElement.hidden = rel.value !== "Custom";
          });
          relSource = field(body, L("\u0645\u0635\u062F\u0631 \u0627\u0644\u0639\u0644\u0627\u0642\u0629 / \u0645\u0631\u062C\u0639\u0647\u0627", "Relation source / reference"), el("input", "amm-input"));
          relSource.value = initial.relSource || "";
          relSource.placeholder = L("\u0645\u062B\u0627\u0644: \u0643\u062A\u0627\u0628 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0635\u2026 \u0623\u0648 \u0645\u0644\u0627\u062D\u0638\u0627\u062A\u064A", "e.g. textbook p.\u2026 or my notes");
          relStatus = field(body, L("\u062D\u0627\u0644\u0629 \u0627\u0644\u062A\u062D\u0642\u0642", "Verification status"), el("select", "amm-select"));
          [
            ["unverified", L("\u26A0 \u063A\u064A\u0631 \u0645\u0648\u062B\u0651\u0642\u0629", "\u26A0 Unverified")],
            ["student-notes", L("\u0645\u0646 \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0637\u0627\u0644\u0628", "From student notes")],
            ["checked", L("\u2713 \u0645\u0648\u062B\u0651\u0642\u0629 \u0628\u0645\u0635\u062F\u0631", "\u2713 Checked against a source")]
          ].forEach(function(pair) {
            var o = el("option", null, pair[1]);
            o.value = pair[0];
            if (pair[0] === (initial.relStatus || "unverified")) o.selected = true;
            relStatus.append(o);
          });
          relNote = field(body, L("\u0645\u0644\u0627\u062D\u0638\u0629 \u0639\u0644\u0649 \u0627\u0644\u0639\u0644\u0627\u0642\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Relation note (optional)"), el("input", "amm-input"));
          relNote.value = initial.relNote || "";
        }
        if (initial.pick !== false) {
          anatomyPicker(body, function(x) {
            picked = x;
            if (x) text.value = x.en;
          });
        }
        var err = el("div", "amm-err");
        body.append(err);
        var dupConfirmed = false;
        dialogActions(body, [
          { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
          { label: L("\u062D\u0641\u0638", "Save"), kind: "primary", onclick: function() {
            var v = text.value.trim();
            if (!v) {
              err.textContent = L("\u0627\u0643\u062A\u0628 \u0646\u0635 \u0627\u0644\u0639\u0642\u062F\u0629 \u0623\u0648 \u0627\u062E\u062A\u0631 \u0628\u0646\u064A\u0629.", "Enter node text or pick a structure.");
              return;
            }
            var struct = picked && norm(picked.en) === norm(v) ? picked : null;
            if (struct && !dupConfirmed) {
              var dup = findByFj(map.root, struct.fj);
              if (dup && dup.id !== initial.nodeId) {
                dupConfirmed = true;
                err.textContent = L("\u0647\u0630\u0647 \u0627\u0644\u0628\u0646\u064A\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0623\u0635\u0644\u064B\u0627 \u0628\u0639\u0642\u062F\u0629 \xAB", "Already linked to node \u201C") + dup.text + L("\xBB. \u0627\u0636\u063A\u0637 \xAB\u062D\u0641\u0638\xBB \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0644\u0644\u0631\u0628\u0637 \u0631\u063A\u0645 \u0630\u0644\u0643.", "\u201D. Tap Save again to link anyway.");
                return;
              }
            }
            onSubmit({
              text: v,
              desc: desc.value.trim(),
              relation: rel ? rel.value : void 0,
              relationCustom: custom ? custom.value.trim() : "",
              relSource: relSource ? relSource.value.trim() : "",
              relStatus: relStatus ? relStatus.value : void 0,
              relNote: relNote ? relNote.value.trim() : "",
              struct
            });
            close();
          } }
        ]);
      });
    }
    function applyStruct(node, struct) {
      if (struct) {
        node.fj = struct.fj;
        node.en = struct.en;
        node.side = struct.side || void 0;
        node.sys = struct.sys || void 0;
        node.linkSource = LINK_SOURCE;
        node.modelVersion = MODEL_VERSION;
        node.linkStatus = "linked";
      }
    }
    function applyForm(node, v) {
      node.desc = v.desc || void 0;
      if (v.relation) {
        node.relation = v.relation;
        node.relationCustom = v.relationCustom || void 0;
        node.relSource = v.relSource || void 0;
        node.relStatus = v.relStatus || "unverified";
        node.relNote = v.relNote || void 0;
      }
    }
    function renderPanel() {
      var hit = findNode(map.root, st.selectedId) || { node: map.root, parent: null, depth: 0, path: [] };
      var n = hit.node;
      panel.textContent = "";
      panel.append(el("h3", null, n.text));
      var meta = [];
      if (hit.path.length) meta.push(L("\u0627\u0644\u0645\u0633\u0627\u0631: ", "Path: ") + hit.path.map(function(p) {
        return p.text;
      }).join(" \u2190 "));
      if (n.desc) meta.push(n.desc);
      if (n.relation) {
        var stTxt = {
          unverified: L("\u26A0 \u063A\u064A\u0631 \u0645\u0648\u062B\u0651\u0642\u0629", "\u26A0 unverified"),
          "student-notes": L("\u0645\u0646 \u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0637\u0627\u0644\u0628", "student notes"),
          checked: L("\u2713 \u0645\u0648\u062B\u0651\u0642\u0629 \u0628\u0645\u0635\u062F\u0631", "\u2713 checked")
        }[relStatusOf(n)];
        meta.push(L("\u0627\u0644\u0639\u0644\u0627\u0642\u0629: ", "Relation: ") + (n.relation === "Custom" && n.relationCustom ? n.relationCustom : n.relation) + " (" + stTxt + ")" + (n.relSource ? " \xB7 " + L("\u0627\u0644\u0645\u0635\u062F\u0631: ", "Source: ") + n.relSource : " \xB7 " + L("\u0628\u0644\u0627 \u0645\u0635\u062F\u0631 \u0645\u0633\u062C\u0644", "no source recorded")) + (n.relNote ? " \xB7 " + n.relNote : ""));
      }
      var lastChange = (map.changeLog || []).filter(function(c) {
        return c.nodeId === n.id;
      }).pop();
      if (lastChange) meta.push(L("\u0622\u062E\u0631 \u062A\u063A\u064A\u064A\u0631 \u0645\u0633\u062C\u0644: ", "Last logged change: ") + ({
        text: L("\u0627\u0644\u0646\u0635", "text"),
        relation: L("\u0627\u0644\u0639\u0644\u0627\u0642\u0629", "relation"),
        relationCustom: L("\u0627\u0644\u0639\u0644\u0627\u0642\u0629 \u0627\u0644\u0645\u062E\u0635\u0635\u0629", "custom relation"),
        add: L("\u0625\u0636\u0627\u0641\u0629", "add"),
        delete: L("\u062D\u0630\u0641", "delete"),
        link3d: L("\u0631\u0628\u0637 3D", "3D link"),
        unlink3d: L("\u0625\u0644\u063A\u0627\u0621 \u0631\u0628\u0637 3D", "3D unlink"),
        "add-from-3d": L("\u0625\u0636\u0627\u0641\u0629 \u0645\u0646 \u0627\u0644\u0639\u0627\u0631\u0636", "added from viewer")
      }[lastChange.field] || lastChange.field) + " \xAB" + lastChange.from + "\xBB \u2190 \xAB" + lastChange.to + "\xBB" + (lastChange.source ? " \xB7 " + lastChange.source : ""));
      meta.push(L("\u0623\u0628\u0646\u0627\u0621 \u0645\u0628\u0627\u0634\u0631\u0648\u0646", "Children") + " " + n.children.length + " \xB7 " + L("\u0623\u062D\u0641\u0627\u062F", "Descendants") + " " + (countNodes(n) - 1));
      if (n.fj) {
        meta.push(n.linkStatus === "unavailable" ? "3D structure unavailable \u2014 " + n.fj + " " + L("(\u0627\u0644\u0628\u0646\u064A\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0627\u0644\u0641\u0647\u0631\u0633 \u0627\u0644\u062D\u0627\u0644\u064A\u061B \u0627\u0644\u0639\u0642\u062F\u0629 \u0645\u062D\u0641\u0648\u0638\u0629 \u0643\u0645\u0627 \u0647\u064A)", "(structure not in current index; node kept as-is)") : "3D: " + (n.en || n.text) + " \xB7 " + n.fj + (n.side ? " \xB7 " + n.side : "") + (n.sys ? " \xB7 " + n.sys : "") + " \xB7 " + (n.linkSource || LINK_SOURCE));
      }
      panel.append(el("div", "amm-meta", meta.join(" \xB7 ")));
      var actions = el("div", "amm-actions");
      actions.append(btn("amm-btn primary", L("\uFF0B \u0627\u0628\u0646", "\uFF0B Child"), function() {
        nodeForm(L("\u0639\u0642\u062F\u0629 \u0627\u0628\u0646 \u062C\u062F\u064A\u062F\u0629", "New child node"), { relation: "Part of" }, function(v) {
          beginEdit();
          var child = addNode(map, n.id, v.text, { relation: v.relation });
          applyForm(child, v);
          applyStruct(child, v.struct);
          logChange(map, child.id, "add", "", v.text, v.relSource);
          changed(child.id);
        });
      }));
      if (hit.parent) actions.append(btn("amm-btn", L("\uFF0B \u0623\u062E", "\uFF0B Sibling"), function() {
        nodeForm(L("\u0639\u0642\u062F\u0629 \u0623\u062E \u062C\u062F\u064A\u062F\u0629", "New sibling node"), { relation: n.relation || "Part of" }, function(v) {
          beginEdit();
          var sib = addNode(map, hit.parent.id, v.text, { relation: v.relation });
          applyForm(sib, v);
          applyStruct(sib, v.struct);
          logChange(map, sib.id, "add", "", v.text, v.relSource);
          changed(sib.id);
        });
      }));
      actions.append(btn("amm-btn", L("\u270E \u062A\u062D\u0631\u064A\u0631", "\u270E Edit"), function() {
        nodeForm(
          L("\u062A\u062D\u0631\u064A\u0631 \u0627\u0644\u0639\u0642\u062F\u0629", "Edit node"),
          {
            text: n.text,
            desc: n.desc,
            nodeId: n.id,
            relation: hit.parent ? n.relation || "Part of" : null,
            relationCustom: n.relationCustom,
            relSource: n.relSource,
            relStatus: relStatusOf(n),
            relNote: n.relNote
          },
          function(v) {
            beginEdit();
            var oldText = n.text, oldRel = n.relation || "";
            n.text = v.text.slice(0, MAX_TEXT);
            applyForm(n, v);
            applyStruct(n, v.struct);
            if (oldText !== n.text) logChange(map, n.id, "text", oldText, n.text, v.relSource);
            if (v.relation && oldRel !== v.relation)
              logChange(map, n.id, "relation", oldRel, v.relation, v.relSource);
            if (hit.depth === 0 && !map.title) map.title = n.text;
            changed(n.id);
          }
        );
      }));
      if (n.children.length) actions.append(btn(
        "amm-btn",
        n.collapsed ? L("\u0641\u0631\u062F \u0627\u0644\u0641\u0631\u0639", "Expand") : L("\u0637\u064A \u0627\u0644\u0641\u0631\u0639", "Collapse"),
        function() {
          beginEdit();
          n.collapsed = !n.collapsed;
          changed(n.id);
        }
      ));
      actions.append(btn("amm-btn", L("\u25CE \u062A\u0648\u0633\u064A\u0637", "\u25CE Center"), function() {
        centerOn(n.id, true);
      }));
      if (n.fj && n.linkStatus !== "unavailable")
        actions.append(btn("amm-btn primary", L("\u0639\u0631\u0636 3D", "View 3D"), function() {
          summon3D(n);
        }));
      actions.append(btn("amm-btn", n.fj ? L("\u0625\u0639\u0627\u062F\u0629 \u0631\u0628\u0637 3D", "Re-link 3D") : L("\u0631\u0628\u0637 \u0628\u0628\u0646\u064A\u0629 3D", "Link 3D structure"), function() {
        openDialog(L("\u0631\u0628\u0637 \u0627\u0644\u0639\u0642\u062F\u0629 \u0628\u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629", "Link node to a structure"), function(body, close) {
          var picked = null;
          anatomyPicker(body, function(x) {
            picked = x;
          });
          var err = el("div", "amm-err");
          body.append(err);
          dialogActions(body, [
            { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
            ...n.fj ? [{ label: L("\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0631\u0628\u0637", "Unlink"), kind: "danger", onclick: function() {
              beginEdit();
              logChange(map, n.id, "unlink3d", n.fj, "", "");
              delete n.fj;
              delete n.en;
              delete n.side;
              delete n.sys;
              delete n.linkSource;
              delete n.modelVersion;
              delete n.linkStatus;
              close();
              changed(n.id);
            } }] : [],
            { label: L("\u0631\u0628\u0637", "Link"), kind: "primary", onclick: function() {
              if (!picked) {
                err.textContent = L("\u0627\u062E\u062A\u0631 \u0628\u0646\u064A\u0629 \u0645\u0646 \u0627\u0644\u0646\u062A\u0627\u0626\u062C \u0623\u0648\u0644\u064B\u0627.", "Pick a structure from the results first.");
                return;
              }
              var dup = findByFj(map.root, picked.fj);
              if (dup && dup.id !== n.id && !err.dataset.dupOk) {
                err.dataset.dupOk = "1";
                err.textContent = L("\u0647\u0630\u0647 \u0627\u0644\u0628\u0646\u064A\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0623\u0635\u0644\u064B\u0627 \u0628\u0639\u0642\u062F\u0629 \xAB", "Already linked to node \u201C") + dup.text + L("\xBB. \u0627\u0636\u063A\u0637 \xAB\u0631\u0628\u0637\xBB \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0644\u0644\u0631\u0628\u0637 \u0631\u063A\u0645 \u0630\u0644\u0643.", "\u201D. Tap Link again to link anyway.");
                return;
              }
              beginEdit();
              logChange(map, n.id, "link3d", n.fj || "", picked.fj, LINK_SOURCE);
              applyStruct(n, picked);
              close();
              changed(n.id);
            } }
          ]);
        });
      }));
      if (hit.parent) actions.append(btn("amm-btn danger", L("\u{1F5D1} \u062D\u0630\u0641", "\u{1F5D1} Delete"), function() {
        var doDelete = function() {
          beginEdit();
          logChange(map, n.id, "delete", n.text, "", "");
          hit.parent.children = hit.parent.children.filter(function(c) {
            return c.id !== n.id;
          });
          changed(hit.parent.id);
        };
        openDialog(L("\u062D\u0630\u0641 \u0627\u0644\u0639\u0642\u062F\u0629\u061F", "Delete node?"), function(body, close) {
          body.append(el("p", null, n.children.length ? L("\xAB", "\u201C") + n.text + L("\xBB \u0644\u0647\u0627 ", "\u201D has ") + (countNodes(n) - 1) + L(" \u0639\u0642\u062F\u0629 \u062A\u062D\u062A\u0647\u0627. \u0633\u064A\u064F\u062D\u0630\u0641 \u0627\u0644\u0641\u0631\u0639 \u0643\u0644\u0647. \u064A\u0645\u0643\u0646 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0628\u0640\u21A9.", " nodes under it. The whole branch will be deleted. Undo with \u21A9.") : L("\u0633\u064A\u064F\u062D\u0630\u0641 \xAB", "\u201C") + n.text + L("\xBB. \u064A\u0645\u0643\u0646 \u0627\u0644\u062A\u0631\u0627\u062C\u0639 \u0628\u0640\u21A9.", "\u201D will be deleted. Undo with \u21A9.")));
          dialogActions(body, [
            { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
            { label: L("\u062D\u0630\u0641", "Delete"), kind: "danger", onclick: function() {
              close();
              doDelete();
            } }
          ]);
        });
      }));
      panel.append(actions);
      var styleRow = el("div", "amm-actions");
      styleRow.style.marginTop = "10px";
      if (hit.parent) {
        var relSel = relationSelect(n.relation || "Part of");
        relSel.style.width = "auto";
        relSel.style.flex = "1";
        relSel.style.minWidth = "150px";
        relSel.setAttribute("aria-label", L("\u0639\u0644\u0627\u0642\u0629 \u0627\u0644\u0639\u0642\u062F\u0629 \u0628\u0627\u0644\u0623\u0645", "Relation to parent"));
        relSel.addEventListener("change", function() {
          beginEdit();
          logChange(map, n.id, "relation", n.relation || "", relSel.value, n.relSource || "");
          n.relation = relSel.value;
          if (relStatusOf(n) === "checked") n.relStatus = "unverified";
          changed(n.id);
        });
        styleRow.append(relSel);
        if (n.relation === "Custom") {
          var customIn = el("input", "amm-input");
          customIn.value = n.relationCustom || "";
          customIn.placeholder = L("\u0639\u0644\u0627\u0642\u0629 \u0645\u062E\u0635\u0635\u0629\u2026", "Custom relation\u2026");
          customIn.style.flex = "1";
          customIn.style.minWidth = "130px";
          customIn.setAttribute("aria-label", L("\u0639\u0644\u0627\u0642\u0629 \u0645\u062E\u0635\u0635\u0629", "Custom relation"));
          customIn.addEventListener("change", function() {
            beginEdit();
            logChange(map, n.id, "relationCustom", n.relationCustom || "", customIn.value.trim(), n.relSource || "");
            n.relationCustom = customIn.value.trim() || void 0;
            changed(n.id);
          });
          styleRow.append(customIn);
        }
      }
      var sw = el("div", "amm-swatches");
      COLORS.forEach(function(c) {
        var b = btn("amm-swatch" + (n.color === c ? " on" : ""), "", function() {
          beginEdit();
          n.color = c;
          changed(n.id);
        }, L("\u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0639", "Branch color") + " " + c);
        b.style.background = c;
        sw.append(b);
      });
      styleRow.append(sw);
      panel.append(styleRow);
    }
    function exportDialog() {
      openDialog(L("\u062A\u0635\u062F\u064A\u0631 \u0627\u0644\u062E\u0631\u064A\u0637\u0629", "Export map"), function(body, close) {
        body.append(el("p", "amm-note", L(
          "JSON \u064A\u062D\u0641\u0638 \u0643\u0644 \u0634\u064A\u0621 (\u0627\u0644\u0639\u0642\u062F \u0648\u0627\u0644\u0639\u0644\u0627\u0642\u0627\u062A \u0648\u0631\u0648\u0627\u0628\u0637 3D) \u0644\u0644\u0646\u0633\u062E \u0627\u0644\u0627\u062D\u062A\u064A\u0627\u0637\u064A \u0648\u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F. SVG/PNG \u0635\u0648\u0631\u0629 \u0644\u0644\u0639\u0631\u0636 \u0648\u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629.",
          "JSON keeps everything (nodes, relations, 3D links) for backup/import. SVG/PNG is an image for viewing/sharing."
        )));
        dialogActions(body, [
          { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
          { label: "JSON", kind: "primary", onclick: function() {
            download(safeName(map.title) + ".json", new Blob([exportJSON(map)], { type: "application/json" }));
            close();
          } },
          { label: "SVG", onclick: function() {
            download(safeName(map.title) + ".svg", new Blob([exportSVG(map)], { type: "image/svg+xml" }));
            close();
          } },
          { label: "PNG", onclick: function() {
            exportPNG(map).then(function(b) {
              download(safeName(map.title) + ".png", b);
            }).catch(function() {
            });
            close();
          } }
        ]);
      });
    }
    var pointers = /* @__PURE__ */ new Map(), lastPinch = 0, moved = 0;
    canvas.addEventListener("pointerdown", function(e) {
      if (e.target.closest(".amm-node")) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
      }
    });
    canvas.addEventListener("pointermove", function(e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        st.tx += dx;
        st.ty += dy;
        moved += Math.abs(dx) + Math.abs(dy);
        applyTransform();
      } else if (pointers.size === 2) {
        var pts = [...pointers.values()];
        var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        var rect = canvas.getBoundingClientRect();
        var mx = (pts[0].x + pts[1].x) / 2 - rect.left;
        var my = (pts[0].y + pts[1].y) / 2 - rect.top;
        if (lastPinch > 0 && d > 0) zoomBy(d / lastPinch, mx, my);
        lastPinch = d;
      }
    });
    var endPointer = function(e) {
      var had = pointers.has(e.pointerId);
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinch = 0;
      if (had && pointers.size === 0) scheduleViewportSave();
    };
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("wheel", function(e) {
      e.preventDefault();
      var rect = canvas.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });
    draw();
    requestAnimationFrame(function() {
      if (current !== st) return;
      if (!restoreViewport()) overviewFit();
    });
    saveEl.textContent = L("\u0645\u062D\u0641\u0648\u0638\u0629 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643", "Saved on your device");
    return st;
  }
  var observerInstalled = false;
  function installOverlayButton() {
    if (observerInstalled || !document.body) return;
    observerInstalled = true;
    var inject = function() {
      var head = document.querySelector(".axo-head");
      if (!head || head.querySelector(".amm-axo-btn")) return;
      var b = btn(
        "axo-btn amm-axo-btn",
        L("\uFF0B \u062E\u0631\u064A\u0637\u0629", "\uFF0B Map"),
        function() {
          addCurrentToMap();
        },
        L("\u0625\u0636\u0627\u0641\u0629 \u0647\u0630\u0647 \u0627\u0644\u0628\u0646\u064A\u0629 \u0625\u0644\u0649 \u062E\u0631\u064A\u0637\u0629 \u0630\u0647\u0646\u064A\u0629", "Add this structure to a mind map")
      );
      head.append(b);
    };
    new MutationObserver(inject).observe(document.body, { childList: true, subtree: true });
    inject();
  }
  function addCurrentToMap() {
    var ov = window.ApexAnatomyOverlay;
    var state = ov && ov.state ? ov.state() : null;
    var fj = state && state.fjs && state.fjs[0];
    if (!fj) return;
    loadIndex().then(function() {
      var struct = byFj.get(fj) || { fj, en: state.ens && state.ens[0] || fj, side: "", sys: "" };
      return listMaps().then(function(maps) {
        openDialog(L("\u0625\u0636\u0627\u0641\u0629 \u0625\u0644\u0649 \u062E\u0631\u064A\u0637\u0629", "Add to mind map"), function(body, close) {
          body.append(el("p", null, struct.en + " \xB7 " + struct.fj));
          if (!maps.length) {
            body.append(el("p", "amm-note", L(
              "\u0644\u0627 \u062E\u0631\u0627\u0626\u0637 \u0628\u0639\u062F \u2014 \u0633\u062A\u064F\u0646\u0634\u0623 \u062E\u0631\u064A\u0637\u0629 \u062C\u062F\u064A\u062F\u0629 \u0645\u0631\u0643\u0632\u0647\u0627 \u0647\u0630\u0647 \u0627\u0644\u0628\u0646\u064A\u0629.",
              "No maps yet \u2014 a new map centered on this structure will be created."
            )));
            dialogActions(body, [
              { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
              { label: L("\u0625\u0646\u0634\u0627\u0621 \u062E\u0631\u064A\u0637\u0629", "Create map"), kind: "primary", onclick: function() {
                var map = createMap(struct.en, createNode(
                  struct.en,
                  { fj: struct.fj, en: struct.en, side: struct.side, sys: struct.sys }
                ));
                saveMap(map).then(function() {
                  close();
                  if (location.hash.indexOf("mindmap") < 0) location.hash = "#/mindmap";
                });
              } }
            ]);
            return;
          }
          var lastId = null;
          try {
            lastId = localStorage.getItem("apex.mindmap.last");
          } catch (e) {
          }
          var mapSel = el("select", "amm-select");
          maps.forEach(function(m) {
            var o = el("option", null, m.title);
            o.value = m.id;
            if (m.id === lastId) o.selected = true;
            mapSel.append(o);
          });
          field(body, L("\u0627\u0644\u062E\u0631\u064A\u0637\u0629", "Map"), mapSel);
          var whereSel = el("select", "amm-select");
          [["child", L("\u0627\u0628\u0646 \u0644\u0644\u0645\u0631\u0643\u0632", "Child of center")], ["branch", L("\u0641\u0631\u0639 \u0631\u0626\u064A\u0633\u064A \u062C\u062F\u064A\u062F", "New main branch")]].forEach(function(pair) {
            var o = el("option", null, pair[1]);
            o.value = pair[0];
            whereSel.append(o);
          });
          field(body, L("\u0627\u0644\u0645\u0648\u0636\u0639", "Position"), whereSel);
          var warn = el("div", "amm-err");
          body.append(warn);
          var confirmedDup = false;
          dialogActions(body, [
            { label: L("\u0625\u0644\u063A\u0627\u0621", "Cancel"), onclick: close },
            { label: L("\u0625\u0636\u0627\u0641\u0629", "Add"), kind: "primary", onclick: function() {
              getMap(mapSel.value).then(function(map) {
                if (!map) {
                  close();
                  return;
                }
                var dup = findByFj(map.root, struct.fj);
                if (dup && !confirmedDup) {
                  confirmedDup = true;
                  warn.textContent = L("\u0647\u0630\u0647 \u0627\u0644\u0628\u0646\u064A\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0623\u0635\u0644\u064B\u0627 \u0641\u064A \u0627\u0644\u062E\u0631\u064A\u0637\u0629 (\xAB", "Already in this map (\u201C") + dup.text + L("\xBB). \u0627\u0636\u063A\u0637 \xAB\u0625\u0636\u0627\u0641\u0629\xBB \u0645\u0631\u0629 \u0623\u062E\u0631\u0649 \u0644\u0644\u0625\u0636\u0627\u0641\u0629 \u0631\u063A\u0645 \u0630\u0644\u0643.", "\u201D). Tap Add again to add anyway.");
                  return;
                }
                var opts = { fj: struct.fj, en: struct.en, side: struct.side, sys: struct.sys, relation: "Part of" };
                var node;
                if (whereSel.value === "branch" && map.root.children.length) {
                  opts.color = COLORS[map.root.children.length % COLORS.length];
                  node = addNode(map, map.root.id, struct.en, opts);
                } else {
                  node = addNode(map, map.root.id, struct.en, opts);
                }
                logChange(map, node.id, "add-from-3d", "", struct.en, LINK_SOURCE);
                saveMap(map).then(function() {
                  close();
                  if (current && current.map.id === map.id) {
                    current.map.root = map.root;
                    current.changed(node.id);
                  } else if (location.hash.indexOf("mindmap") < 0) {
                    location.hash = "#/mindmap";
                  }
                });
              });
            } }
          ]);
        });
      });
    }).catch(function() {
    });
  }
  window.ApexMindMap = {
    version: "5.297",
    addCurrentToMap,
    installOverlayButton,
    render: function(view, ctx) {
      installOverlayButton();
      return render(view, ctx);
    },
    _test: {
      createMap,
      createNode,
      addNode,
      countNodes,
      findNode,
      findByFj,
      exportJSON,
      importJSON,
      exportSVG,
      exportPNG,
      relStatusOf,
      logChange,
      templateGermLayers,
      searchStructures,
      layout,
      saveMap,
      listMaps,
      getMap,
      deleteMap,
      summon3D,
      refreshLinkStatus,
      RELATIONS,
      SCHEMA,
      openEditor: function(mapId) {
        var view = document.getElementById("view");
        var root = view && view.querySelector(".amm");
        if (!root) return Promise.reject(new Error("mindmap view not rendered"));
        return openEditor(root, mapId);
      },
      state: function() {
        if (!current) return null;
        return {
          mapId: current.map.id,
          title: current.map.title,
          nodes: countNodes(current.map.root),
          selectedId: current.selectedId,
          scale: current.scale,
          tx: current.tx,
          ty: current.ty,
          viewport: current.map.viewport || null,
          history: current.history.length,
          future: current.future.length,
          lodBucket: current.lodBucket
        };
      },
      fitAll: function() {
        if (current) current.fitAll(true);
      },
      overviewFit: function() {
        if (current) current.overviewFit();
      },
      centerOn: function(id) {
        if (current) current.centerOn(id || current.selectedId, true);
      },
      undo: function() {
        if (current) current.undo();
      },
      redo: function() {
        if (current) current.redo();
      },
      flushSave: function() {
        return current ? current.flushSave() : Promise.resolve();
      },
      setViewport: function(scale, tx2, ty) {
        if (!current) return;
        current.scale = scale;
        current.tx = tx2;
        current.ty = ty;
        current.draw();
      },
      select: function(id) {
        if (current) current.select(id, true);
      },
      currentMap: function() {
        return current ? current.map : null;
      }
    }
  };
  installOverlayButton();
})();
