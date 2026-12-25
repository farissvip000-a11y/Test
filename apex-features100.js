(function(root) {
  "use strict";
  var EXCLUDED = [67, 69, 70];
  function isExcluded(n) {
    return EXCLUDED.indexOf(+n) !== -1;
  }
  function assertAllowed(n) {
    if (isExcluded(n)) throw new Error("feature " + n + " excluded by Fariss decision");
    return true;
  }
  var clamp = function(v, a, b) {
    return Math.min(b, Math.max(a, v));
  };
  var now = function() {
    return Date.now();
  };
  var uid = function(p) {
    return (p || "id") + "-" + now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  };
  function normAr(s) {
    return String(s || "").toLowerCase().replace(/[ً-ٰٟ]/g, "").replace(/[إأآ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").replace(/^ال/, "").trim();
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var mem = {};
  var store = {
    get: function(k, d) {
      try {
        var v = root.localStorage && root.localStorage.getItem("apex-f100-" + k);
        return v ? JSON.parse(v) : k in mem ? mem[k] : d;
      } catch (e) {
        return k in mem ? mem[k] : d;
      }
    },
    set: function(k, v) {
      mem[k] = v;
      try {
        if (root.localStorage) root.localStorage.setItem("apex-f100-" + k, JSON.stringify(v));
      } catch (e) {
      }
      return v;
    }
  };
  var PIN_COLORS = { origin: "#2563eb", insertion: "#dc2626" };
  function makePin(muscle, kind, point, label) {
    assertAllowed(8);
    if (!PIN_COLORS[kind]) throw new Error("pin kind must be origin|insertion");
    if (!Array.isArray(point) || point.length !== 3 || point.some(function(x) {
      return !isFinite(x);
    })) throw new Error("pin point must be [x,y,z]");
    return { id: uid("pin"), feature: 8, muscle: String(muscle || ""), kind, color: PIN_COLORS[kind], point: point.slice(), label: String(label || (kind === "origin" ? "\u0645\u0646\u0634\u0623" : "\u0625\u062F\u062E\u0627\u0644")) };
  }
  function pinsForMuscle(pins, muscle) {
    return (pins || []).filter(function(p) {
      return normAr(p.muscle) === normAr(muscle);
    });
  }
  function pinCompleteness(pins, muscle) {
    var p = pinsForMuscle(pins, muscle);
    return { origin: p.some(function(x) {
      return x.kind === "origin";
    }), insertion: p.some(function(x) {
      return x.kind === "insertion";
    }), complete: p.some(function(x) {
      return x.kind === "origin";
    }) && p.some(function(x) {
      return x.kind === "insertion";
    }) };
  }
  function dist3(a, b) {
    return Math.sqrt(a.reduce(function(s, v, i) {
      return s + Math.pow(v - b[i], 2);
    }, 0));
  }
  function angle3(a, vertex, b) {
    var u = a.map(function(v, i) {
      return v - vertex[i];
    }), w = b.map(function(v, i) {
      return v - vertex[i];
    });
    var du = Math.sqrt(u.reduce(function(s, v) {
      return s + v * v;
    }, 0)), dw = Math.sqrt(w.reduce(function(s, v) {
      return s + v * v;
    }, 0));
    if (!du || !dw) throw new Error("degenerate angle points");
    var cos = clamp(u.reduce(function(s, v, i) {
      return s + v * w[i];
    }, 0) / (du * dw), -1, 1);
    return Math.acos(cos) * 180 / Math.PI;
  }
  function measure(points, unitScale) {
    assertAllowed(9);
    var s = unitScale || 1;
    if (!points || points.length < 2) throw new Error("need >=2 points");
    var out = { feature: 9, segments: [] };
    for (var i = 1; i < points.length; i++) out.segments.push(dist3(points[i - 1], points[i]) * s);
    out.total = out.segments.reduce(function(a, b) {
      return a + b;
    }, 0);
    if (points.length >= 3) out.angleDeg = angle3(points[0], points[1], points[2]);
    return out;
  }
  var MICRO_UNITS = [
    { id: "nephron", en: "Nephron", ar: "\u0646\u0641\u0631\u0648\u0646", organ: "kidney", derived: true, parts: ["glomerulus", "Bowman capsule", "proximal tubule", "loop of Henle", "distal tubule", "collecting duct"] },
    { id: "alveolus", en: "Alveolus", ar: "\u062D\u0648\u064A\u0635\u0644\u0629 \u0647\u0648\u0627\u0626\u064A\u0629", organ: "lung", derived: true, parts: ["alveolar wall", "capillary network", "surfactant layer"] },
    { id: "sarcomere", en: "Sarcomere", ar: "\u0633\u0627\u0631\u0643\u0648\u0645\u064A\u0631", organ: "skeletal muscle", derived: true, parts: ["Z disc", "actin filaments", "myosin filaments", "A band", "I band"] },
    { id: "osteon", en: "Osteon", ar: "\u0639\u0638\u0645\u0648\u0646 (\u0647\u0627\u0641\u0631\u0633)", organ: "bone", derived: true, parts: ["central canal", "lamellae", "lacunae", "canaliculi"] },
    { id: "villus", en: "Intestinal villus", ar: "\u0632\u063A\u0627\u0628\u0629 \u0645\u0639\u0648\u064A\u0629", organ: "small intestine", derived: true, parts: ["enterocytes", "microvilli", "lacteal", "capillaries"] },
    { id: "lobule-liver", en: "Hepatic lobule", ar: "\u0641\u0635\u064A\u0635 \u0643\u0628\u062F\u064A", organ: "liver", derived: true, parts: ["central vein", "hepatocyte cords", "sinusoids", "portal triad"] }
  ];
  function microUnit(id) {
    assertAllowed(10);
    var u = MICRO_UNITS.filter(function(x) {
      return x.id === id;
    })[0];
    if (!u) throw new Error("unknown micro unit");
    return Object.assign({}, u, { label: "\u0648\u062D\u062F\u0629 \u0645\u0634\u062A\u0642\u0629 \u062A\u0639\u0644\u064A\u0645\u064A\u0629 \u2014 \u0644\u064A\u0633\u062A \u0645\u0646 BodyParts3D", source: "derived" });
  }
  function overlaySummon(structure, from) {
    assertAllowed(11);
    if (!structure) throw new Error("structure required");
    return { feature: 11, structure: String(structure), from: from || "reader", mode: "free-360-overlay", rotate: true, zoom: true, closeReturnsTo: from || "reader", delegate: "ApexAnatomyOverlay" };
  }
  function samehResolve(map, imageId) {
    assertAllowed(12);
    var e = map && map.entries && (map.entries[imageId] || (Array.isArray(map.entries) ? map.entries.filter(function(x) {
      return x.image_id === imageId || x.id === imageId;
    })[0] : null));
    if (!e) return { feature: 12, found: false, imageId, note: "\u063A\u064A\u0631 \u0645\u0631\u0628\u0648\u0637\u0629 \u0628\u0639\u062F \u2014 \u0644\u0627 \u062A\u062E\u0645\u064A\u0646" };
    return { feature: 12, found: true, imageId, structures: e.structures || [], side: e.side || null, sideGuessed: false, proxy: !!(e.proxy || e.model_status === "proxy"), absent: e.model_status === "absent" };
  }
  function boundary(nodes, ids, label) {
    assertAllowed(18);
    var sel = (nodes || []).filter(function(n) {
      return ids.indexOf(n.id) !== -1;
    });
    if (!sel.length) throw new Error("boundary needs nodes");
    var xs = sel.map(function(n) {
      return n.x || 0;
    }), ys = sel.map(function(n) {
      return n.y || 0;
    });
    return { feature: 18, id: uid("bound"), label: String(label || "\u0645\u062C\u0645\u0648\u0639\u0629"), nodeIds: sel.map(function(n) {
      return n.id;
    }), box: { x: Math.min.apply(null, xs) - 24, y: Math.min.apply(null, ys) - 24, w: Math.max.apply(null, xs) - Math.min.apply(null, xs) + 48, h: Math.max.apply(null, ys) - Math.min.apply(null, ys) + 48 } };
  }
  function descendants(nodes, id) {
    var kids = {};
    (nodes || []).forEach(function(n) {
      if (n.parent) (kids[n.parent] = kids[n.parent] || []).push(n.id);
    });
    var out = [], stack = [id];
    while (stack.length) {
      var c = stack.pop();
      out.push(c);
      (kids[c] || []).forEach(function(k) {
        stack.push(k);
      });
    }
    return out;
  }
  function focusBranch(nodes, id) {
    assertAllowed(19);
    var keep = descendants(nodes, id);
    return { feature: 19, focus: id, visible: keep, dimmed: (nodes || []).map(function(n) {
      return n.id;
    }).filter(function(x) {
      return keep.indexOf(x) === -1;
    }) };
  }
  function nodeTasks(nodes) {
    assertAllowed(20);
    var list = (nodes || []).map(function(n, i) {
      return { id: n.id, num: i + 1, task: !!n.task, done: !!n.done };
    });
    var tasks = list.filter(function(x) {
      return x.task;
    });
    return { feature: 20, numbered: list, tasks: tasks.length, done: tasks.filter(function(x) {
      return x.done;
    }).length, progress: tasks.length ? tasks.filter(function(x) {
      return x.done;
    }).length / tasks.length : 0 };
  }
  function attachToNode(node, att) {
    assertAllowed(21);
    if (!att || ["image", "file", "link"].indexOf(att.kind) === -1) throw new Error("attachment kind image|file|link");
    if (att.kind === "link" && !/^https?:\/\//.test(att.url || "")) throw new Error("link must be http(s)");
    var n = Object.assign({}, node);
    n.attachments = (n.attachments || []).concat([{ id: uid("att"), kind: att.kind, url: att.url || "", name: att.name || att.url || "" }]);
    return n;
  }
  function bulkEdit(nodes, ids, patch) {
    assertAllowed(22);
    var allowed = ["color", "shape", "done", "task", "collapsed"];
    var clean = {};
    Object.keys(patch || {}).forEach(function(k) {
      if (allowed.indexOf(k) !== -1) clean[k] = patch[k];
    });
    return (nodes || []).map(function(n) {
      return ids.indexOf(n.id) !== -1 ? Object.assign({}, n, clean) : n;
    });
  }
  function mindBackup(maps) {
    assertAllowed(24);
    return { feature: 24, kind: "apex-mind-backup", v: 1, at: (/* @__PURE__ */ new Date()).toISOString(), maps: maps || [] };
  }
  function mindRestore(bundle) {
    assertAllowed(24);
    if (!bundle || bundle.kind !== "apex-mind-backup" || !Array.isArray(bundle.maps)) throw new Error("invalid mind backup");
    return bundle.maps;
  }
  function readOnlyGuard(readOnly, action) {
    assertAllowed(24);
    if (readOnly && action !== "view") throw new Error("read-only mode: " + action + " blocked");
    return true;
  }
  function linkGraph(notes) {
    assertAllowed(28);
    var byTitle = {};
    (notes || []).forEach(function(n) {
      byTitle[normAr(n.title)] = n.id;
    });
    var edges = [], backlinks = {};
    (notes || []).forEach(function(n) {
      var m, re = /\[\[([^\]|]+)/g;
      while (m = re.exec(n.body || "")) {
        var t = byTitle[normAr(m[1])];
        if (t && t !== n.id) {
          edges.push({ from: n.id, to: t });
          (backlinks[t] = backlinks[t] || []).push(n.id);
        }
      }
    });
    return { feature: 28, edges, backlinks, orphans: (notes || []).filter(function(n) {
      return !edges.some(function(e) {
        return e.from === n.id || e.to === n.id;
      });
    }).map(function(n) {
      return n.id;
    }) };
  }
  function sourceAnchor(note, anchor) {
    assertAllowed(29);
    if (!anchor || ["page", "structure", "card", "node", "file"].indexOf(anchor.kind) === -1) throw new Error("anchor kind page|structure|card|node|file");
    return Object.assign({}, note, { anchor: { kind: anchor.kind, ref: String(anchor.ref || ""), label: String(anchor.label || anchor.ref || "") } });
  }
  var NOTE_TEMPLATES = {
    // 31 قوالب طبية
    "\u0645\u062D\u0627\u0636\u0631\u0629": "# {{title}}\n## \u0623\u0647\u062F\u0627\u0641\n- \n## \u0645\u0644\u062E\u0635\n\n## \u0646\u0642\u0627\u0637 \u0627\u0645\u062A\u062D\u0627\u0646\n- ",
    "\u0639\u0636\u0644\u0629": "# {{title}}\n- \u0627\u0644\u0645\u0646\u0634\u0623: \n- \u0627\u0644\u0625\u062F\u062E\u0627\u0644: \n- \u0627\u0644\u0639\u0635\u0628: \n- \u0627\u0644\u0641\u0639\u0644: ",
    "\u062D\u0627\u0644\u0629": "# {{title}}\n## \u0627\u0644\u0634\u0643\u0648\u0649\n\n## \u0627\u0644\u0641\u062D\u0635\n\n## \u0627\u0644\u062A\u0634\u062E\u064A\u0635 \u0627\u0644\u062A\u0641\u0631\u064A\u0642\u064A\n- ",
    "\u0645\u0635\u0637\u0644\u062D\u0627\u062A": "# {{title}}\n| English | \u0639\u0631\u0628\u064A |\n|---|---|\n|  |  |"
  };
  function noteFromTemplate(name, title) {
    assertAllowed(31);
    var t = NOTE_TEMPLATES[name];
    if (!t) throw new Error("unknown template");
    return { id: uid("note"), title: title || name, body: t.replace("{{title}}", title || name), folder: "\u0639\u0627\u0645", archived: false, trashed: false, at: now() };
  }
  function noteOrganize(notes, id, op, folder) {
    assertAllowed(31);
    return (notes || []).map(function(n) {
      if (n.id !== id) return n;
      var c = Object.assign({}, n);
      if (op === "folder") c.folder = folder || "\u0639\u0627\u0645";
      else if (op === "archive") c.archived = true;
      else if (op === "unarchive") c.archived = false;
      else if (op === "trash") c.trashed = true;
      else if (op === "restore") c.trashed = false;
      else throw new Error("bad op");
      return c;
    });
  }
  function richBlock(kind, data) {
    assertAllowed(32);
    data = data || {};
    if (kind === "task") return "- [" + (data.done ? "x" : " ") + "] " + (data.text || "");
    if (kind === "image") return "![" + (data.alt || "") + "](" + (data.src || "") + ")";
    if (kind === "table") {
      var rows = data.rows || [];
      if (!rows.length) throw new Error("table needs rows");
      return rows.map(function(r, i) {
        return "| " + r.join(" | ") + " |" + (i === 0 ? "\n|" + r.map(function() {
          return "---";
        }).join("|") + "|" : "");
      }).join("\n");
    }
    throw new Error("block kind task|table|image");
  }
  var PAPER_TEMPLATES = ["blank", "lined", "grid", "dots", "anatomy-sketch"];
  function penNotebook(name, paper) {
    assertAllowed(33);
    if (PAPER_TEMPLATES.indexOf(paper) === -1) throw new Error("unknown paper");
    return { feature: 33, id: uid("pen"), name: name || "\u062F\u0641\u062A\u0631 \u0642\u0644\u0645", paper, strokes: [], shapes: [] };
  }
  function pointInPolygon(pt, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (yi > pt[1] !== yj > pt[1] && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function lassoSelect(strokes, poly) {
    assertAllowed(33);
    return (strokes || []).filter(function(s) {
      return (s.points || []).some(function(p) {
        return pointInPolygon(p, poly);
      });
    }).map(function(s) {
      return s.id;
    });
  }
  function snapShape(points) {
    assertAllowed(33);
    if (!points || points.length < 2) throw new Error("need points");
    var xs = points.map(function(p) {
      return p[0];
    }), ys = points.map(function(p) {
      return p[1];
    });
    var w = Math.max.apply(null, xs) - Math.min.apply(null, xs), h = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var closed = dist3(points[0].concat(0), points[points.length - 1].concat(0)) < 0.25 * Math.max(w, h, 1);
    return { feature: 33, shape: !closed ? "line" : Math.abs(w - h) < 0.2 * Math.max(w, h) ? "circle" : "rect", box: { x: Math.min.apply(null, xs), y: Math.min.apply(null, ys), w, h } };
  }
  function obsidianBundle(notes) {
    assertAllowed(34);
    return (notes || []).filter(function(n) {
      return !n.trashed;
    }).map(function(n) {
      var fm = '---\ntitle: "' + String(n.title || "").replace(/"/g, "'") + '"\nfolder: ' + (n.folder || "\u0639\u0627\u0645") + (n.anchor ? "\nsource: " + n.anchor.kind + ":" + n.anchor.ref : "") + "\n---\n";
      return { path: (n.folder || "\u0639\u0627\u0645") + "/" + String(n.title || n.id).replace(/[\\/:*?"<>|]/g, "-") + ".md", content: fm + (n.body || "") };
    });
  }
  function fsrsCalibrate(reviews, weights) {
    assertAllowed(40);
    reviews = reviews || [];
    if (reviews.length < 400) return { feature: 40, ready: false, have: reviews.length, need: 400, note: "\u0644\u0627 \u0645\u0639\u0627\u064A\u0631\u0629 \u0642\u0628\u0644 400 \u0645\u0631\u0627\u062C\u0639\u0629 \u2014 \u0627\u0644\u0623\u0648\u0632\u0627\u0646 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u062A\u0628\u0642\u0649" };
    var best = null;
    [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15].forEach(function(m) {
      var loss = 0;
      reviews.forEach(function(r) {
        var p = clamp((r.predicted || 0.9) * m, 0.01, 0.99);
        var y = r.recalled ? 1 : 0;
        loss += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      });
      if (!best || loss < best.loss) best = { multiplier: m, loss: loss / reviews.length };
    });
    return { feature: 40, ready: true, have: reviews.length, retentionMultiplier: best.multiplier, logLoss: best.loss, weights: weights || null, note: "\u0645\u0639\u0627\u064A\u0631\u0629 \u0627\u062D\u062A\u0641\u0627\u0638 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632\u061B \u0623\u0648\u0632\u0627\u0646 FSRS \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u0644\u0627 \u062A\u064F\u0633\u062A\u0628\u062F\u0644 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627" };
  }
  function deckSettings(deck, patch) {
    assertAllowed(41);
    var s = Object.assign({ newPerDay: 20, reviewsPerDay: 200, retention: 0.9 }, deck && deck.settings || {}, patch || {});
    s.newPerDay = clamp(Math.round(s.newPerDay), 0, 500);
    s.reviewsPerDay = clamp(Math.round(s.reviewsPerDay), 0, 2e3);
    s.retention = clamp(s.retention, 0.7, 0.99);
    return Object.assign({}, deck, { settings: s });
  }
  function applyDeckLimits(cards, settings, doneToday) {
    assertAllowed(41);
    doneToday = doneToday || { new: 0, reviews: 0 };
    var news = cards.filter(function(c) {
      return c.state === "new";
    }).slice(0, Math.max(0, settings.newPerDay - doneToday.new));
    var revs = cards.filter(function(c) {
      return c.state !== "new" && c.due <= now();
    }).slice(0, Math.max(0, settings.reviewsPerDay - doneToday.reviews));
    return news.concat(revs);
  }
  function customStudy(cards, filter) {
    assertAllowed(42);
    filter = filter || {};
    return (cards || []).filter(function(c) {
      if (filter.tag && (c.tags || []).indexOf(filter.tag) === -1) return false;
      if (filter.deck && c.deck !== filter.deck) return false;
      if (filter.onlyDue && !(c.due <= now())) return false;
      if (filter.onlyLapses && !(c.lapses > 0)) return false;
      if (filter.aheadDays != null && !(c.due <= now() + filter.aheadDays * 864e5)) return false;
      return true;
    }).slice(0, filter.limit || 100);
  }
  function audioCard(front, audioRef) {
    assertAllowed(43);
    if (!audioRef) throw new Error("audio required");
    return { feature: 43, id: uid("card"), type: "audio", front: String(front || "\u0627\u0633\u062A\u0645\u0639 \u0648\u0623\u062C\u0628"), audio: audioRef, back: "" };
  }
  function apkgKind(entryNames) {
    assertAllowed(44);
    var names = entryNames || [];
    var modern = names.indexOf("collection.anki21b") !== -1, legacy = names.indexOf("collection.anki2") !== -1 || names.indexOf("collection.anki21") !== -1;
    var media = names.filter(function(n) {
      return /\.(mp3|ogg|wav|m4a|png|jpg|jpeg|gif|webp)$/i.test(n) || /^\d+$/.test(n);
    });
    return { feature: 44, modern, legacy, supported: modern || legacy, mediaEntries: media.length, note: modern ? "anki21b: \u064A\u064F\u0641\u0643 zstd/protobuf \u0641\u064A \u0645\u0633\u0627\u0631 \u0627\u0644\u0627\u0633\u062A\u064A\u0631\u0627\u062F" : legacy ? "\u0635\u064A\u063A\u0629 \u0642\u062F\u064A\u0645\u0629 \u0645\u062F\u0639\u0648\u0645\u0629" : "\u0644\u064A\u0633 apkg \u0645\u0639\u0631\u0648\u0641\u064B\u0627" };
  }
  function zipEntryNames(bytes) {
    var names = [], i = 0, dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (i + 30 <= bytes.length && dv.getUint32(i, true) === 67324752) {
      var nlen = dv.getUint16(i + 26, true), elen = dv.getUint16(i + 28, true), csize = dv.getUint32(i + 18, true);
      var name = "";
      for (var j = 0; j < nlen; j++) name += String.fromCharCode(bytes[i + 30 + j]);
      names.push(name);
      if (csize === 4294967295) break;
      i += 30 + nlen + elen + csize;
    }
    return names;
  }
  function autoBackupDue(lastAt, intervalH, at) {
    assertAllowed(45);
    return !lastAt || (at || now()) - lastAt >= (intervalH || 24) * 36e5;
  }
  function cardsBackup(cards) {
    assertAllowed(45);
    return { feature: 45, kind: "apex-cards-backup", v: 1, at: (/* @__PURE__ */ new Date()).toISOString(), count: (cards || []).length, cards: cards || [] };
  }
  function cardsFromHighlight(text, source) {
    assertAllowed(46);
    var t = String(text || "").trim();
    if (t.length < 8) throw new Error("highlight too short");
    var cloze = t.replace(/([A-Za-z][A-Za-z-]{3,})/, "{{c1::$1}}");
    return [{ id: uid("card"), type: "cloze", front: cloze, back: t, source: source || null }];
  }
  function cardsFromMind(nodes) {
    assertAllowed(46);
    var byParent = {};
    (nodes || []).forEach(function(n) {
      if (n.parent) (byParent[n.parent] = byParent[n.parent] || []).push(n);
    });
    return (nodes || []).filter(function(n) {
      return byParent[n.id];
    }).map(function(n) {
      return { id: uid("card"), type: "basic", front: "\u0645\u0627 \u0641\u0631\u0648\u0639 \xAB" + n.text + "\xBB\u061F", back: byParent[n.id].map(function(k) {
        return k.text;
      }).join("\u060C "), source: { kind: "node", ref: n.id } };
    });
  }
  function audioPlayerState(track) {
    assertAllowed(50);
    return { feature: 50, kind: "audio", title: track && track.title || "", src: track && track.src || "", rate: 1, loop: false, pos: 0, bookmarks: [] };
  }
  function audioControl(st, op, val) {
    assertAllowed(50);
    var s = Object.assign({}, st);
    if (op === "rate") s.rate = clamp(val, 0.5, 2);
    else if (op === "seek") s.pos = Math.max(0, val);
    else if (op === "loop") s.loop = !!val;
    else if (op === "bookmark") s.bookmarks = s.bookmarks.concat([{ at: s.pos, label: val || "" }]);
    else throw new Error("bad audio op");
    return s;
  }
  function imageView(op, st, val) {
    assertAllowed(51);
    var s = Object.assign({ zoom: 1, rotate: 0, panX: 0, panY: 0, fullscreen: false }, st || {});
    if (op === "zoom") s.zoom = clamp(s.zoom * val, 0.25, 8);
    else if (op === "rotate") s.rotate = (s.rotate + 90) % 360;
    else if (op === "pan") {
      s.panX += val[0];
      s.panY += val[1];
    } else if (op === "fullscreen") s.fullscreen = !!val;
    else if (op === "reset") s = { zoom: 1, rotate: 0, panX: 0, panY: 0, fullscreen: s.fullscreen };
    else throw new Error("bad image op");
    s.transform = "translate(" + s.panX + "px," + s.panY + "px) scale(" + s.zoom + ") rotate(" + s.rotate + "deg)";
    return s;
  }
  function textSearch(text, query) {
    assertAllowed(52);
    var out = [], q = normAr(query);
    if (!q) return out;
    String(text || "").split("\n").forEach(function(line, i) {
      if (normAr(line).indexOf(q) !== -1) out.push({ line: i + 1, text: line, highlight: line.replace(new RegExp("(" + String(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>") });
    });
    return out;
  }
  function offlineMediaList(items) {
    assertAllowed(53);
    return (items || []).map(function(m) {
      return { id: m.id, title: m.title || "", kind: m.kind || "file", cached: !!m.cached, bytes: m.bytes || 0, action: m.cached ? "\u062A\u0634\u063A\u064A\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646" : "\u062A\u062D\u0645\u064A\u0644 \u0639\u0646\u062F \u0627\u0644\u0637\u0644\u0628" };
    });
  }
  function ocrGate(opts) {
    assertAllowed(54);
    opts = opts || {};
    if (opts.dataSaver) return { feature: 54, allowed: false, reason: "\u0648\u0636\u0639 \u062A\u0648\u0641\u064A\u0631 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u064A\u0645\u0646\u0639 \u062A\u062D\u0645\u064A\u0644 \u0645\u062D\u0631\u0643 OCR" };
    if (!opts.userRequested) return { feature: 54, allowed: false, reason: "OCR \u0639\u0646\u062F \u0627\u0644\u0637\u0644\u0628 \u0641\u0642\u0637 \u2014 \u0644\u0627 \u062A\u062D\u0645\u064A\u0644 \u062E\u0644\u0641\u064A" };
    return { feature: 54, allowed: true, load: "on-demand", cacheAfterFirst: true, lang: "ara+eng", note: "\u064A\u064F\u062D\u0645\u064E\u0651\u0644 \u0645\u0631\u0629 \u0639\u0646\u062F \u0623\u0648\u0644 \u0637\u0644\u0628 \u062B\u0645 \u064A\u0639\u0645\u0644 \u0645\u0646 \u0627\u0644\u0643\u0627\u0634" };
  }
  function parseSubtitles(text) {
    assertAllowed(55);
    var cues = [], blocks = String(text || "").replace(/\r/g, "").split(/\n\n+/);
    blocks.forEach(function(b) {
      var m = b.match(/(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3})/);
      if (!m) return;
      var toSec = function(t) {
        var p = t.replace(",", ".").split(":");
        return +p[0] * 3600 + +p[1] * 60 + +p[2];
      };
      cues.push({ start: toSec(m[1]), end: toSec(m[2]), text: b.split("\n").filter(function(l) {
        return l.indexOf("-->") === -1 && !/^\d+$/.test(l.trim()) && l.trim() !== "WEBVTT";
      }).join(" ").trim() });
    });
    return cues.sort(function(a, b) {
      return a.start - b.start;
    });
  }
  function cueAt(cues, t) {
    assertAllowed(55);
    return (cues || []).filter(function(c) {
      return t >= c.start && t <= c.end;
    })[0] || null;
  }
  function pdfNav(outline, links) {
    assertAllowed(56);
    var flat = [];
    (function walk(items, depth) {
      (items || []).forEach(function(it) {
        flat.push({ title: it.title, page: it.page, depth });
        walk(it.children, depth + 1);
      });
    })(outline, 0);
    return { feature: 56, toc: flat, links: (links || []).filter(function(l) {
      return l.page != null;
    }).map(function(l) {
      return { fromPage: l.fromPage, toPage: l.page, label: l.label || "" };
    }) };
  }
  function resumeSave(fileId, pos) {
    assertAllowed(57);
    var all = store.get("resume", {});
    all[fileId] = { pos, at: now() };
    store.set("resume", all);
    return all[fileId];
  }
  function resumeGet(fileId) {
    assertAllowed(57);
    return store.get("resume", {})[fileId] || null;
  }
  function highlightToCard(hl) {
    assertAllowed(58);
    if (!hl || !hl.text) throw new Error("highlight text required");
    return { id: uid("card"), type: "basic", front: "\u0627\u0634\u0631\u062D: \xAB" + hl.text.slice(0, 120) + "\xBB", back: hl.text, source: { kind: "page", ref: (hl.fileId || "") + "#p" + (hl.page || 1), label: "\u0635\u0641\u062D\u0629 " + (hl.page || 1) }, backlink: "apex://file/" + (hl.fileId || "") + "?page=" + (hl.page || 1) };
  }
  function luminance(hex) {
    var c = hex.replace("#", "");
    var rgb = [0, 2, 4].map(function(i) {
      var v = parseInt(c.substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }
  function slideTextColor(imageAvgHex) {
    assertAllowed(61);
    var cands = ["#ffffff", "#111111", "#ffe45e", "#7df9ff"].map(function(c) {
      return { color: c, ratio: contrast(c, imageAvgHex) };
    }).sort(function(a, b) {
      return b.ratio - a.ratio;
    });
    var pick = cands[0];
    return { feature: 61, color: pick.color, ratio: Math.round(pick.ratio * 100) / 100, passes: pick.ratio >= 4.5, shadow: pick.color === "#111111" ? "0 1px 2px rgba(255,255,255,.85)" : "0 2px 6px rgba(0,0,0,.9)", scrim: pick.ratio < 4.5 ? "rgba(0,0,0,.55)" : "transparent" };
  }
  function medicalImageLibrary(items) {
    assertAllowed(64);
    return (items || []).filter(function(i) {
      return i && i.src;
    }).map(function(i) {
      return { id: i.id || uid("img"), title: i.title || "", topic: i.topic || "\u0639\u0627\u0645", src: i.src, license: i.license || "\u063A\u064A\u0631 \u0645\u0630\u0643\u0648\u0631\u0629 \u2014 \u062A\u062D\u0642\u0642 \u0642\u0628\u0644 \u0627\u0644\u0646\u0634\u0631" };
    });
  }
  function mergeDecks(a, b) {
    assertAllowed(65);
    var slides = [].concat(a && a.slides || [], b && b.slides || []).map(function(s, i) {
      return Object.assign({}, s, { order: i + 1, from: i < (a && a.slides || []).length ? a.title || "\u0627\u0644\u0623\u0648\u0644" : b.title || "\u0627\u0644\u062B\u0627\u0646\u064A" });
    });
    return { feature: 65, title: (a && a.title || "") + " + " + (b && b.title || ""), slides };
  }
  function printDeckHtml(deck) {
    assertAllowed(66);
    return '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>@page{size:A4 landscape;margin:10mm}section{page-break-after:always;font-family:sans-serif}img{max-width:100%}</style></head><body>' + (deck && deck.slides || []).map(function(s) {
      return "<section><h2>" + esc(s.title || "") + "</h2>" + (s.image ? '<img src="' + esc(s.image) + '">' : "") + "<p>" + esc(s.text || "") + "</p></section>";
    }).join("") + "</body></html>";
  }
  function osceStation(st) {
    assertAllowed(68);
    if (!st || !st.title) throw new Error("station title required");
    return { feature: 68, id: st.id || uid("osce"), title: st.title, minutes: st.minutes || 5, image: st.image || null, tasks: st.tasks || [], checklist: (st.checklist || []).map(function(c) {
      return { item: c, done: false };
    }) };
  }
  function osceScore(station) {
    assertAllowed(68);
    var c = station.checklist || [];
    return { done: c.filter(function(x) {
      return x.done;
    }).length, total: c.length, pct: c.length ? Math.round(100 * c.filter(function(x) {
      return x.done;
    }).length / c.length) : 0 };
  }
  function pomodoro(lesson, focusMin, breakMin) {
    assertAllowed(71);
    return { feature: 71, lesson: lesson || "", focusMin: focusMin || 25, breakMin: breakMin || 5, phase: "focus", cycles: 0, startedAt: now() };
  }
  function pomodoroNext(p) {
    assertAllowed(71);
    var n = Object.assign({}, p);
    if (p.phase === "focus") {
      n.phase = "break";
      n.cycles = p.cycles + 1;
    } else n.phase = "focus";
    n.startedAt = now();
    return n;
  }
  function examPlan(examDate, topics, today) {
    assertAllowed(72);
    var t0 = today ? new Date(today) : /* @__PURE__ */ new Date();
    var ex = new Date(examDate);
    var days = Math.ceil((ex - t0) / 864e5);
    if (days < 0) throw new Error("exam date passed");
    var list = (topics || []).slice();
    var plan = [];
    for (var d = days; d >= 1; d--) {
      var date = new Date(ex.getTime() - d * 864e5);
      plan.push({ date: date.toISOString().slice(0, 10), daysBefore: d, topic: list.length ? list[(days - d) % list.length] : "\u0645\u0631\u0627\u062C\u0639\u0629 \u0639\u0627\u0645\u0629", kind: d === 1 ? "\u0645\u0631\u0627\u062C\u0639\u0629 \u0623\u062E\u064A\u0631\u0629 \u062E\u0641\u064A\u0641\u0629" : "\u0645\u0630\u0627\u0643\u0631\u0629 + \u0623\u0633\u0626\u0644\u0629" });
    }
    return { feature: 72, daysLeft: days, plan };
  }
  function errorAnalysis(attempts) {
    assertAllowed(73);
    var by = {};
    (attempts || []).forEach(function(a) {
      var k = a.topic || "\u0639\u0627\u0645";
      by[k] = by[k] || { topic: k, total: 0, wrong: 0 };
      by[k].total++;
      if (!a.correct) by[k].wrong++;
    });
    return Object.values(by).map(function(x) {
      return Object.assign(x, { errorRate: x.total ? x.wrong / x.total : 0 });
    }).sort(function(a, b) {
      return b.errorRate - a.errorRate;
    });
  }
  function dailyQuickTest(cards, n) {
    assertAllowed(74);
    return (cards || []).filter(function(c) {
      return c.due <= now();
    }).sort(function(a, b) {
      return a.due - b.due;
    }).slice(0, n || 10);
  }
  var TERMS = [
    // 75 مصطلحات أساسية مسكلو (معروفة عامة) + نطق عبر speechSynthesis عند الطلب
    { en: "femur", ar: "\u0639\u0638\u0645 \u0627\u0644\u0641\u062E\u0630" },
    { en: "tibia", ar: "\u0627\u0644\u0638\u0646\u0628\u0648\u0628" },
    { en: "fibula", ar: "\u0627\u0644\u0634\u0638\u064A\u0629" },
    { en: "patella", ar: "\u0627\u0644\u0631\u0636\u0641\u0629" },
    { en: "humerus", ar: "\u0639\u0638\u0645 \u0627\u0644\u0639\u0636\u062F" },
    { en: "radius", ar: "\u0627\u0644\u0643\u0639\u0628\u0631\u0629" },
    { en: "ulna", ar: "\u0627\u0644\u0632\u0646\u062F" },
    { en: "scapula", ar: "\u0644\u0648\u062D \u0627\u0644\u0643\u062A\u0641" },
    { en: "clavicle", ar: "\u0627\u0644\u062A\u0631\u0642\u0648\u0629" },
    { en: "pelvis", ar: "\u0627\u0644\u062D\u0648\u0636" },
    { en: "cartilage", ar: "\u063A\u0636\u0631\u0648\u0641" },
    { en: "ligament", ar: "\u0631\u0628\u0627\u0637" },
    { en: "tendon", ar: "\u0648\u062A\u0631" },
    { en: "joint", ar: "\u0645\u0641\u0635\u0644" },
    { en: "muscle", ar: "\u0639\u0636\u0644\u0629" },
    { en: "nerve", ar: "\u0639\u0635\u0628" }
  ];
  function termSearch(q) {
    assertAllowed(75);
    var n = normAr(q);
    return TERMS.filter(function(t) {
      return !n || normAr(t.en).indexOf(n) !== -1 || normAr(t.ar).indexOf(n) !== -1;
    });
  }
  function speakTerm(term) {
    assertAllowed(75);
    return { feature: 75, text: term.en, lang: "en-US", via: "speechSynthesis", note: "\u0627\u0644\u0646\u0637\u0642 \u0635\u0648\u062A \u0627\u0644\u062C\u0647\u0627\u0632\u060C \u064A\u0639\u0645\u0644 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0625\u0646 \u062A\u0648\u0641\u0631" };
  }
  function runChallenge(questions, answers) {
    assertAllowed(76);
    var qs = questions || [];
    var correct = qs.filter(function(q, i) {
      return answers && answers[i] === q.answer;
    }).length;
    return { feature: 76, total: qs.length, correct, score: qs.length ? Math.round(100 * correct / qs.length) : 0, boost: correct * 10 };
  }
  var MAILBOX_LIMIT = 20 * 1024 * 1024;
  function mailboxCheck(bytes, limit) {
    assertAllowed(77);
    var lim = limit || MAILBOX_LIMIT;
    return { feature: 77, bytes, limit: lim, ok: bytes <= lim, label: "\u0627\u0644\u062D\u062F " + Math.round(lim / 1048576) + "MB \u2014 \u0645\u0644\u0641\u0643 " + (bytes / 1048576).toFixed(1) + "MB", pct: Math.round(100 * bytes / lim) };
  }
  function mediaCard(m) {
    assertAllowed(78);
    return { feature: 78, id: m.id || uid("media"), title: m.title || "\u0645\u0644\u0641", kind: m.kind || "file", bytes: m.bytes || 0, state: m.cached ? "\u0645\u062D\u0641\u0648\u0638 \u0623\u0648\u0641\u0644\u0627\u064A\u0646" : "\u0644\u0644\u062A\u062D\u0645\u064A\u0644", action: m.cached ? "\u0641\u062A\u062D" : "\u062A\u062D\u0645\u064A\u0644" };
  }
  function voiceSession(state, event) {
    assertAllowed(79);
    var trans = { idle: { start: "listening" }, listening: { stop: "thinking", error: "idle" }, thinking: { reply: "speaking", error: "idle" }, speaking: { done: "listening", stop: "idle" } };
    var next = trans[state] && trans[state][event];
    if (!next) throw new Error("bad voice transition " + state + "/" + event);
    return { feature: 79, state: next, needs: "\u0625\u0630\u0646 \u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646 + \u0645\u0633\u0627\u0631 \u0632\u0648\u0644\u0627\u064A \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632" };
  }
  function mediaRequest(kind, prompt) {
    assertAllowed(80);
    if (["video", "image", "audio"].indexOf(kind) === -1) throw new Error("kind video|image|audio");
    return { feature: 80, kind, prompt: String(prompt || ""), deliverInside: "APEX", status: "\u064A\u064F\u0631\u0633\u0644 \u0644\u0632\u0648\u0644\u0627\u064A \u0648\u064A\u0638\u0647\u0631 \u062F\u0627\u062E\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0639\u0646\u062F \u0648\u0635\u0648\u0644\u0647" };
  }
  function geminiKeyCheck(key) {
    assertAllowed(81);
    var k = String(key || "").trim();
    return { feature: 81, shapeOk: k.length >= 20 && !/\s/.test(k), stored: "local-only", note: "\u0644\u0627 \u064A\u064F\u0631\u0633\u0644 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0644\u0623\u064A \u062E\u0627\u062F\u0645\u061B \u0632\u0631 \xAB\u0627\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u062A\u0627\u062D\xBB \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632 \u0647\u0648 \u0627\u0644\u062D\u0643\u0645" };
  }
  function dailyReport(activity) {
    assertAllowed(82);
    activity = activity || {};
    var lines = ["\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u064A\u0648\u0645 \u2014 APEX 27", "\u0628\u0637\u0627\u0642\u0627\u062A \u0631\u0627\u062C\u0639\u062A\u0647\u0627: " + (activity.reviews || 0), "\u062F\u0631\u0648\u0633 \u0641\u062A\u062D\u062A\u0647\u0627: " + (activity.lessons || 0), "\u062F\u0642\u0627\u0626\u0642 \u062A\u0631\u0643\u064A\u0632: " + (activity.focusMin || 0), "\u0623\u0633\u0626\u0644\u0629 \u062D\u0644\u0644\u062A\u0647\u0627: " + (activity.questions || 0) + " (\u0635\u062D " + (activity.correct || 0) + ")"];
    if (activity.weakTopic) lines.push("\u0623\u0636\u0639\u0641 \u0645\u0648\u0636\u0648\u0639: " + activity.weakTopic);
    return { feature: 82, text: lines.join("\n") };
  }
  function examFromLecture(text, n) {
    assertAllowed(83);
    var sents = String(text || "").split(/(?<=[.!؟])\s+/).map(function(s) {
      return s.trim();
    }).filter(function(s) {
      return s.length > 30;
    });
    return sents.slice(0, n || 10).map(function(s, i) {
      var term = (s.match(/[A-Za-z][A-Za-z-]{3,}/) || ["\u0627\u0644\u0645\u0635\u0637\u0644\u062D"])[0];
      return { id: uid("q"), n: i + 1, question: "\u0623\u0643\u0645\u0644/\u0627\u0634\u0631\u062D \u0645\u0646 \u0627\u0644\u0645\u062D\u0627\u0636\u0631\u0629: " + s.replace(term, "____"), answer: term, sourceSentence: s };
    });
  }
  function lectureSummary(transcript) {
    assertAllowed(84);
    var sents = String(transcript || "").split(/(?<=[.!؟])\s+/).map(function(s) {
      return s.trim();
    }).filter(function(s) {
      return s.length > 25;
    });
    var scored = sents.map(function(s) {
      return { s, score: (s.match(/[A-Za-z]{4,}/g) || []).length + (/\d/.test(s) ? 2 : 0) };
    }).sort(function(a, b) {
      return b.score - a.score;
    });
    var points = scored.slice(0, 8).map(function(x) {
      return x.s;
    });
    return { feature: 84, points, cards: points.map(function(p) {
      return { id: uid("card"), type: "basic", front: "\u0645\u0627 \u0623\u0647\u0645\u064A\u0629: " + p.slice(0, 80) + "\u2026\u061F", back: p };
    }), note: "\u0627\u0633\u062A\u062E\u0631\u0627\u062C\u064A \u0645\u0646 \u0627\u0644\u062A\u0641\u0631\u064A\u063A \u2014 \u0631\u0627\u062C\u0639\u0647 \u0642\u0628\u0644 \u0627\u0644\u0627\u0639\u062A\u0645\u0627\u062F" };
  }
  function updateSize(changedFiles) {
    assertAllowed(85);
    var gz = (changedFiles || []).reduce(function(s, f) {
      return s + (f.gz || Math.round((f.bytes || 0) * 0.3));
    }, 0);
    return { feature: 85, gzBytes: gz, gzMB: Math.round(gz / 10485.76) / 100, light: gz <= 0.2 * 1048576, note: gz <= 0.2 * 1048576 ? "\u062A\u062D\u062F\u064A\u062B \u062E\u0641\u064A\u0641" : "\u0623\u062B\u0642\u0644 \u0645\u0646 \u0647\u062F\u0641 0.2MB \u2014 \u0631\u0627\u062C\u0639 \u0627\u0644\u0645\u0644\u0641\u0627\u062A" };
  }
  function meshoptCheck(glbHeaderText) {
    assertAllowed(86);
    var has = /EXT_meshopt_compression/.test(String(glbHeaderText || ""));
    return { feature: 86, meshopt: has, note: has ? "\u0645\u0636\u063A\u0648\u0637 meshopt" : "\u063A\u064A\u0631 \u0645\u0636\u063A\u0648\u0637 \u2014 \u0627\u0644\u0636\u063A\u0637 \u0627\u0644\u0623\u0639\u0645\u0642 \u062E\u0637\u0648\u0629 \u0628\u0646\u0627\u0621 \u0639\u0644\u0649 \u0627\u0644\u062D\u0632\u0645\u060C \u0644\u0627 \u0639\u0644\u0649 \u0627\u0644\u0647\u0627\u062A\u0641" };
  }
  function buildSearchIndex(docs) {
    assertAllowed(87);
    var idx = {};
    (docs || []).forEach(function(d) {
      normAr(d.title + " " + (d.body || "")).split(/\s+/).forEach(function(w) {
        w = w.replace(/^ال/, "");
        if (w.length > 1) (idx[w] = idx[w] || {})[d.id] = 1;
      });
    });
    return { feature: 87, index: idx, docs: docs || [] };
  }
  function searchIndex(built, query) {
    assertAllowed(87);
    var words = normAr(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var scores = {};
    words.forEach(function(w) {
      Object.keys(built.index).forEach(function(k) {
        if (k.indexOf(w) === 0) Object.keys(built.index[k]).forEach(function(id) {
          scores[id] = (scores[id] || 0) + 1;
        });
      });
    });
    return built.docs.filter(function(d) {
      return scores[d.id];
    }).sort(function(a, b) {
      return scores[b.id] - scores[a.id];
    });
  }
  function fpsMeter(frames) {
    assertAllowed(88);
    if (!frames || frames.length < 2) return { feature: 88, fps: 0, jank: 0 };
    var span = (frames[frames.length - 1] - frames[0]) / 1e3;
    var fps = span ? (frames.length - 1) / span : 0;
    var jank = 0;
    for (var i = 1; i < frames.length; i++) if (frames[i] - frames[i - 1] > 50) jank++;
    return { feature: 88, fps: Math.round(fps * 10) / 10, jankFrames: jank, verdict: fps >= 50 ? "\u0633\u0644\u0633" : fps >= 30 ? "\u0645\u0642\u0628\u0648\u0644" : "\u0644\u0627\u063A \u2014 \u064A\u062D\u062A\u0627\u062C \u062A\u062E\u0641\u064A\u0641" };
  }
  function dataSaverGuard(enabled, action) {
    assertAllowed(89);
    var bg = ["background-download", "prefetch", "auto-update-media", "ocr-load"];
    if (enabled && bg.indexOf(action) !== -1) return { feature: 89, allowed: false, reason: "\u062A\u0648\u0641\u064A\u0631 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0635\u0627\u0631\u0645: \u0644\u0627 \u062A\u062D\u0645\u064A\u0644 \u062E\u0644\u0641\u064A" };
    return { feature: 89, allowed: true };
  }
  function fullBackup(parts) {
    assertAllowed(90);
    parts = parts || {};
    return { feature: 90, kind: "apex-full-backup", v: 1, at: (/* @__PURE__ */ new Date()).toISOString(), sections: Object.keys(parts), data: parts };
  }
  function fullRestore(bundle) {
    assertAllowed(90);
    if (!bundle || bundle.kind !== "apex-full-backup" || !bundle.data) throw new Error("invalid full backup \u2014 \u0644\u0645 \u064A\u064F\u0645\u0633 \u0634\u064A\u0621");
    return { sections: Object.keys(bundle.data), data: bundle.data, safe: true, note: "\u062A\u062D\u0642\u0642 \u0642\u0628\u0644 \u0627\u0644\u0643\u062A\u0627\u0628\u0629\u061B \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0644\u0627 \u062A\u0645\u0633\u062D \u0645\u0627 \u0644\u0645 \u064A\u0634\u0645\u0644\u0647 \u0627\u0644\u0646\u0633\u062E" };
  }
  function syncDecision(choice) {
    assertAllowed(91);
    if (["manual-file", "cloud", "none"].indexOf(choice) === -1) return { feature: 91, status: "waiting-fariss", options: ["manual-file", "cloud", "none"], note: "\u0627\u0644\u0645\u0632\u0627\u0645\u0646\u0629 \u0644\u0627 \u062A\u064F\u0641\u0639\u064E\u0651\u0644 \u0628\u0644\u0627 \u0642\u0631\u0627\u0631 \u0641\u0627\u0631\u0633" };
    return { feature: 91, status: "decided", choice };
  }
  function twoTapResolver(items, query) {
    assertAllowed(92);
    var q = normAr(query);
    return (items || []).filter(function(i) {
      return normAr(i.title).indexOf(q) !== -1;
    }).slice(0, 8).map(function(i) {
      return { title: i.title, href: i.href, taps: 1 };
    });
  }
  var DESIGN_BATCH = { features: [93, 94, 95, 96, 97, 98, 99, 100], rule: "\u0628\u0631\u0648\u0645\u0628\u062A \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u062F\u0641\u0639\u0629 \u0648\u0627\u062D\u062F\u0629 \u0641\u064A \u0646\u0634\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u2014 \u0644\u0627 \u062A\u0642\u0633\u064A\u0645" };
  function buttonPrefs(player, patch) {
    assertAllowed(93);
    var all = store.get("buttons", {});
    var cur = all[player] || { hidden: [], order: [], pinned: [] };
    if (patch === "reset") cur = { hidden: [], order: [], pinned: [] };
    else if (patch) cur = Object.assign({}, cur, patch);
    all[player] = cur;
    store.set("buttons", all);
    return cur;
  }
  function applyButtonPrefs(buttons, prefs) {
    assertAllowed(93);
    prefs = prefs || { hidden: [], order: [], pinned: [] };
    var vis = (buttons || []).filter(function(b) {
      return prefs.hidden.indexOf(b.id) === -1;
    });
    vis.sort(function(a, b) {
      var pa = prefs.pinned.indexOf(a.id) !== -1 ? 0 : 1, pb = prefs.pinned.indexOf(b.id) !== -1 ? 0 : 1;
      if (pa !== pb) return pa - pb;
      var oa = prefs.order.indexOf(a.id), ob = prefs.order.indexOf(b.id);
      return (oa === -1 ? 99 : oa) - (ob === -1 ? 99 : ob);
    });
    return vis;
  }
  function focusMode(on) {
    assertAllowed(94);
    store.set("focus", !!on);
    if (typeof document !== "undefined" && document.body) document.body.classList.toggle("apex-focus-mode", !!on);
    return { feature: 94, on: !!on, note: "\u064A\u062E\u0641\u064A \u0643\u0644 \u0634\u064A\u0621 \u0625\u0644\u0627 \u0627\u0644\u0645\u062D\u062A\u0648\u0649\u061B \u0632\u0631 \u0627\u0644\u062E\u0631\u0648\u062C \u064A\u0628\u0642\u0649" };
  }
  var ICONS = {
    // 95 أيقونات مرسومة SVG بلا إيموجي
    bone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 10a2.5 2.5 0 1 1 2-4l6 6a2.5 2.5 0 1 1 4 2 2.5 2.5 0 1 1-2 4l-6-6a2.5 2.5 0 1 1-4-2z"/></svg>',
    muscle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 20c-2-6 1-13 7-15 4-1 7 2 6 6-1 5-6 9-13 9z"/><path d="M6 20c3-5 7-9 12-11"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/></svg>',
    brain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 3 5c1 0 2-1 2-2V6c0-1 0-2 0-2zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-3 5c-1 0-2-1-2-2V6c0-1 0-2 0-2z"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="6" cy="19" r="2"/><path d="M7 6l3 4M17 7l-3 3M8 17l2-3"/></svg>'
  };
  function icon(name) {
    assertAllowed(95);
    return ICONS[name] || "";
  }
  var IDENTITY = {
    // 96 هوية بلا قوالب AI بنفسجية: حبر/ورق/قمة
    name: "APEX 27 \u2014 \u0627\u0644\u0642\u0645\u0629",
    ink: "#14201c",
    paper: "#f7f3ea",
    accent: "#0e7c66",
    accent2: "#c8552e",
    dark: "#0d1512",
    rule: "\u0644\u0627 \u062A\u062F\u0631\u062C\u0627\u062A \u0628\u0646\u0641\u0633\u062C\u064A\u0629\u061B \u0623\u0644\u0648\u0627\u0646 \u062D\u0628\u0631 \u0648\u0648\u0631\u0642 \u0648\u0642\u0645\u0629\u060C \u062A\u0628\u0627\u064A\u0646 \u22654.5"
  };
  var FONTS = { heading: '"Noto Kufi Arabic","Cairo",sans-serif', body: '"Noto Naskh Arabic","Amiri",serif', note: "\u062E\u0637\u0648\u0637 \u0646\u0638\u0627\u0645 \u0623\u0648\u0644\u064B\u0627 \u2014 \u0644\u0627 \u062A\u062D\u0645\u064A\u0644 \u062E\u0637 \u064A\u0623\u0643\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0625\u0644\u0627 \u0628\u0637\u0644\u0628" };
  function devicePrefs(kind, patch) {
    assertAllowed(98);
    if (["phone", "tablet"].indexOf(kind) === -1) throw new Error("phone|tablet");
    var all = store.get("devicePrefs", {});
    all[kind] = Object.assign({ fontScale: 1, density: "normal" }, all[kind] || {}, patch || {});
    store.set("devicePrefs", all);
    return all[kind];
  }
  function a11yAudit(elements) {
    assertAllowed(99);
    var issues = [];
    (elements || []).forEach(function(e) {
      if ((e.w || 44) < 44 || (e.h || 44) < 44) issues.push({ id: e.id, issue: "\u0647\u062F\u0641 \u0644\u0645\u0633 \u0623\u0635\u063A\u0631 \u0645\u0646 44px" });
      if (e.fg && e.bg && contrast(e.fg, e.bg) < 4.5) issues.push({ id: e.id, issue: "\u062A\u0628\u0627\u064A\u0646 " + contrast(e.fg, e.bg).toFixed(2) + " < 4.5" });
    });
    return { feature: 99, checked: (elements || []).length, issues, pass: issues.length === 0 };
  }
  function decisionLog(entry) {
    assertAllowed(100);
    var log = store.get("decisions", []);
    if (entry) {
      log.push(Object.assign({ at: (/* @__PURE__ */ new Date()).toISOString() }, entry));
      store.set("decisions", log);
    }
    return log;
  }
  var REGISTRY = {};
  [
    [8, "\u062F\u0628\u0627\u0628\u064A\u0633 \u0645\u0646\u0634\u0623/\u0625\u062F\u062E\u0627\u0644", "core"],
    [9, "\u0642\u064A\u0627\u0633 \u0645\u0633\u0627\u0641\u0627\u062A \u0648\u0632\u0648\u0627\u064A\u0627", "core"],
    [10, "\u063A\u0648\u0635 \u0645\u062C\u0647\u0631\u064A \u0645\u0634\u062A\u0642 \u0645\u0648\u0633\u0648\u0645", "core"],
    [11, "\u0627\u0633\u062A\u062F\u0639\u0627\u0621 \u0639\u0636\u0648 360 \u0641\u064A \u0627\u0644\u0642\u0627\u0631\u0626", "core"],
    [12, "\u0631\u0628\u0637 \u0635\u0648\u0631\u0629 \u0633\u0627\u0645\u062D \u0628\u0628\u0646\u064A\u062A\u0647\u0627", "core"],
    [18, "\u062D\u062F\u0648\u062F \u062A\u062C\u0645\u064A\u0639 \u062E\u0631\u0627\u0626\u0637", "core"],
    [19, "\u062A\u0631\u0643\u064A\u0632 \u0641\u0631\u0639", "core"],
    [20, "\u0645\u0647\u0627\u0645 \u0648\u062A\u0642\u062F\u0645 \u0648\u062A\u0631\u0642\u064A\u0645 \u0639\u0642\u062F", "core"],
    [21, "\u0645\u0631\u0641\u0642\u0627\u062A \u0648\u0631\u0648\u0627\u0628\u0637 \u0639\u0642\u062F\u0629", "core"],
    [22, "\u062A\u062D\u062F\u064A\u062F \u0645\u062A\u0639\u062F\u062F \u0648\u062A\u062D\u0631\u064A\u0631 \u062C\u0645\u0627\u0639\u064A", "core"],
    [24, "\u0646\u0633\u062E \u062E\u0631\u0627\u0626\u0637 + \u0642\u0631\u0627\u0621\u0629 \u0641\u0642\u0637", "core"],
    [28, "\u0631\u0648\u0627\u0628\u0637 \u0639\u0643\u0633\u064A\u0629 \u0648\u0631\u0633\u0645 \u0631\u0648\u0627\u0628\u0637", "core"],
    [29, "\u0645\u0631\u0627\u0633\u064A \u0645\u0635\u062F\u0631 \u0645\u0644\u0627\u062D\u0638\u0629", "core"],
    [31, "\u0645\u062C\u0644\u062F\u0627\u062A \u0648\u0642\u0648\u0627\u0644\u0628 \u0648\u0633\u0644\u0629 \u0648\u0623\u0631\u0634\u0641\u0629", "core"],
    [32, "\u0645\u062D\u0631\u0631 \u0645\u0647\u0627\u0645/\u062C\u062F\u0648\u0644/\u0635\u0648\u0631\u0629", "core"],
    [33, "\u062F\u0641\u062A\u0631 \u0642\u0644\u0645 \u0648\u0644\u0627\u0633\u0648 \u0648\u0623\u0634\u0643\u0627\u0644", "core"],
    [34, "\u062D\u0632\u0645\u0629 Obsidian", "core"],
    [40, "\u0645\u0639\u0627\u064A\u0631\u0629 FSRS \u0628\u0639\u062F 400", "core"],
    [41, "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0648\u062D\u062F\u0648\u062F \u0645\u062C\u0645\u0648\u0639\u0629", "core"],
    [42, "\u062F\u0631\u0627\u0633\u0629 \u0645\u062E\u0635\u0635\u0629", "core"],
    [43, "\u0628\u0637\u0627\u0642\u0629 \u0635\u0648\u062A", "core"],
    [44, "\u0643\u0634\u0641 apkg \u0627\u0644\u062D\u062F\u064A\u062B \u0648\u0627\u0644\u0635\u0648\u062A", "partial"],
    [45, "\u0646\u0633\u062E \u0628\u0637\u0627\u0642\u0627\u062A \u062A\u0644\u0642\u0627\u0626\u064A", "core"],
    [46, "\u0628\u0637\u0627\u0642\u0627\u062A \u0645\u0646 \u062A\u0638\u0644\u064A\u0644 \u0648\u062E\u0631\u0627\u0626\u0637", "core"],
    [50, "\u0645\u0634\u063A\u0644 \u0635\u0648\u062A \u062D\u0642\u064A\u0642\u064A (\u062D\u0627\u0644\u0629/\u062A\u062D\u0643\u0645)", "core"],
    [51, "\u0645\u0634\u063A\u0644 \u0635\u0648\u0631 \u0632\u0648\u0645/\u062A\u062F\u0648\u064A\u0631", "core"],
    [52, "\u0628\u062D\u062B TXT/DOCX \u0648\u062A\u0638\u0644\u064A\u0644", "core"],
    [53, "\u0648\u0633\u0627\u0626\u0637 \u0632\u0648\u0644\u0627\u064A \u0623\u0648\u0641\u0644\u0627\u064A\u0646", "core"],
    [54, "OCR \u0639\u0646\u062F \u0627\u0644\u0637\u0644\u0628", "partial"],
    [55, "\u062A\u0631\u062C\u0645\u0629 \u0645\u0648\u062D\u062F\u0629 SRT/VTT", "core"],
    [56, "\u0631\u0648\u0627\u0628\u0637 PDF \u0648\u0641\u0647\u0631\u0633", "core"],
    [57, "\u0627\u0633\u062A\u0626\u0646\u0627\u0641 \u0645\u0646 \u062D\u064A\u062B \u0648\u0642\u0641\u062A", "core"],
    [58, "\u062A\u0638\u0644\u064A\u0644 PDF \u0644\u0628\u0637\u0627\u0642\u0629", "core"],
    [61, "\u0623\u0644\u0648\u0627\u0646 \u0646\u0635 \u0634\u0631\u0627\u0626\u062D \u062B\u0627\u0628\u062A\u0629", "core"],
    [64, "\u0645\u0643\u062A\u0628\u0629 \u0635\u0648\u0631 \u0637\u0628\u064A\u0629 \u0645\u062D\u0644\u064A\u0629", "core"],
    [65, "\u062F\u0645\u062C \u0645\u0644\u0641\u064A \u0645\u062D\u0627\u0636\u0631\u0629", "core"],
    [66, "\u062A\u0635\u062F\u064A\u0631 \u0639\u0631\u0636 \u0644\u0644\u0637\u0628\u0627\u0639\u0629 PDF", "core"],
    [68, "OSCE \u0645\u062D\u0637\u0627\u062A \u0648\u0642\u0648\u0627\u0626\u0645", "core"],
    [71, "\u0628\u0648\u0645\u0648\u062F\u0648\u0631\u0648 \u0645\u0631\u0628\u0648\u0637 \u0628\u062F\u0631\u0633", "ui"],
    [72, "\u0639\u062F \u0627\u0645\u062A\u062D\u0627\u0646 \u0648\u062E\u0637\u0629 \u0639\u0643\u0633\u064A\u0629", "ui"],
    [73, "\u062A\u062D\u0644\u064A\u0644 \u0623\u062E\u0637\u0627\u0621 \u0628\u0627\u0644\u0645\u0648\u0636\u0648\u0639", "core"],
    [74, "\u0627\u062E\u062A\u0628\u0627\u0631 \u064A\u0648\u0645\u064A \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u062D\u0642", "core"],
    [75, "\u0645\u0635\u0637\u0644\u062D\u0627\u062A EN/AR \u0628\u0646\u0637\u0642", "ui"],
    [76, "\u062A\u062D\u062F\u064A RUN \u0645\u0633\u0643\u0644\u0648", "core"],
    [77, "\u062D\u062F \u062D\u062C\u0645 \u0628\u0631\u064A\u062F \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644", "core"],
    [78, "\u0628\u0637\u0627\u0642\u0627\u062A \u0648\u0633\u0627\u0626\u0637\u064A", "core"],
    [79, "\u0645\u062D\u0627\u062F\u062B\u0629 \u0635\u0648\u062A\u064A\u0629 (\u0622\u0644\u0629 \u062D\u0627\u0644\u0627\u062A)", "partial"],
    [80, "\u0637\u0644\u0628 \u0648\u0633\u0627\u0626\u0637 \u062F\u0627\u062E\u0644 APEX", "core"],
    [81, "\u0641\u062D\u0635 \u0645\u0641\u062A\u0627\u062D Gemini \u0645\u062D\u0644\u064A", "partial"],
    [82, "\u062A\u0642\u0631\u064A\u0631 \u064A\u0648\u0645\u064A \u0630\u0643\u064A", "ui"],
    [83, "\u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u0646 \u0645\u062D\u0627\u0636\u0631\u0629", "core"],
    [84, "\u062A\u0644\u062E\u064A\u0635 \u0645\u062D\u0627\u0636\u0631\u0629 \u0635\u0648\u062A\u064A\u0629", "core"],
    [85, "\u062D\u062C\u0645 \u062A\u062D\u062F\u064A\u062B \u062E\u0641\u064A\u0641", "core"],
    [86, "\u0641\u062D\u0635 meshopt", "partial"],
    [87, "\u0628\u062D\u062B \u0639\u0631\u0628\u064A \u0628\u0641\u0647\u0631\u0633 \u0645\u062D\u0644\u064A", "core"],
    [88, "\u0642\u064A\u0627\u0633 FPS \u0648\u0644\u0627\u063A", "ui"],
    [89, "\u062A\u0648\u0641\u064A\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0635\u0627\u0631\u0645", "ui"],
    [90, "\u0646\u0633\u062E \u0634\u0627\u0645\u0644 \u0648\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0622\u0645\u0646\u0629", "ui"],
    [91, "\u0645\u0632\u0627\u0645\u0646\u0629 \u0628\u0642\u0631\u0627\u0631 \u0641\u0627\u0631\u0633", "waiting"],
    [92, "\u0641\u062A\u062D \u22642 \u0636\u063A\u0637\u0629", "core"],
    [93, "\u062A\u062E\u0635\u064A\u0635 \u0623\u0632\u0631\u0627\u0631 \u0645\u0634\u063A\u0644", "core"],
    [94, "\u0648\u0636\u0639 \u062A\u0631\u0643\u064A\u0632", "ui"],
    [95, "\u0623\u064A\u0642\u0648\u0646\u0627\u062A SVG \u0637\u0628\u064A\u0629", "ui"],
    [96, "\u0647\u0648\u064A\u0629 \u0628\u0635\u0631\u064A\u0629 \u0628\u0644\u0627 \u0628\u0646\u0641\u0633\u062C\u064A AI", "ui"],
    [97, "\u062E\u0637 \u0639\u0631\u0628\u064A \u0639\u0646\u0627\u0648\u064A\u0646/\u0646\u0635", "ui"],
    [98, "\u062A\u0641\u0636\u064A\u0644\u0627\u062A \u0647\u0627\u062A\u0641/\u062A\u0627\u0628\u0644\u062A", "core"],
    [99, "\u062A\u062F\u0642\u064A\u0642 \u0648\u0635\u0648\u0644\u064A\u0629 44px/\u062A\u0628\u0627\u064A\u0646", "ui"],
    [100, "\u0633\u062C\u0644 \u0642\u0631\u0627\u0631\u0627\u062A \u0648\u0646\u0633\u062E", "ui"]
  ].forEach(function(r) {
    REGISTRY[r[0]] = { n: r[0], ar: r[1], status: r[2] };
  });
  function featureStatus(n) {
    if (isExcluded(n)) return { n: +n, status: "excluded", ar: "\u0645\u0633\u062A\u0628\u0639\u062F\u0629 \u0628\u0642\u0631\u0627\u0631 \u0641\u0627\u0631\u0633 \u2014 \u0644\u0627 \u062A\u0646\u0641\u064A\u0630" };
    return REGISTRY[n] || { n: +n, status: "elsewhere", ar: "\u0639\u0646\u062F \u0641\u0631\u064A\u0642 \u0622\u062E\u0631/\u062C\u0627\u0631\u064A\u0629 \u0633\u0627\u0628\u0642\u064B\u0627" };
  }
  var api = {
    EXCLUDED,
    isExcluded,
    REGISTRY,
    featureStatus,
    DESIGN_BATCH,
    store,
    normAr,
    makePin,
    pinsForMuscle,
    pinCompleteness,
    PIN_COLORS,
    measure,
    dist3,
    angle3,
    MICRO_UNITS,
    microUnit,
    overlaySummon,
    samehResolve,
    boundary,
    descendants,
    focusBranch,
    nodeTasks,
    attachToNode,
    bulkEdit,
    mindBackup,
    mindRestore,
    readOnlyGuard,
    linkGraph,
    sourceAnchor,
    NOTE_TEMPLATES,
    noteFromTemplate,
    noteOrganize,
    richBlock,
    PAPER_TEMPLATES,
    penNotebook,
    lassoSelect,
    snapShape,
    obsidianBundle,
    fsrsCalibrate,
    deckSettings,
    applyDeckLimits,
    customStudy,
    audioCard,
    apkgKind,
    zipEntryNames,
    autoBackupDue,
    cardsBackup,
    cardsFromHighlight,
    cardsFromMind,
    audioPlayerState,
    audioControl,
    imageView,
    textSearch,
    offlineMediaList,
    ocrGate,
    parseSubtitles,
    cueAt,
    pdfNav,
    resumeSave,
    resumeGet,
    highlightToCard,
    contrast,
    slideTextColor,
    medicalImageLibrary,
    mergeDecks,
    printDeckHtml,
    osceStation,
    osceScore,
    pomodoro,
    pomodoroNext,
    examPlan,
    errorAnalysis,
    dailyQuickTest,
    TERMS,
    termSearch,
    speakTerm,
    runChallenge,
    mailboxCheck,
    mediaCard,
    voiceSession,
    mediaRequest,
    geminiKeyCheck,
    dailyReport,
    examFromLecture,
    lectureSummary,
    updateSize,
    meshoptCheck,
    buildSearchIndex,
    searchIndex,
    fpsMeter,
    dataSaverGuard,
    fullBackup,
    fullRestore,
    syncDecision,
    twoTapResolver,
    buttonPrefs,
    applyButtonPrefs,
    focusMode,
    ICONS,
    icon,
    IDENTITY,
    FONTS,
    devicePrefs,
    a11yAudit,
    decisionLog
  };
  root.ApexFeatures100 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
