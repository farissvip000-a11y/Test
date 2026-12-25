"use strict";
(function() {
  (function() {
    "use strict";
    function norm(s) {
      return String(s == null ? "" : s).normalize("NFKC").toLowerCase().replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
    }
    function stripHtml(html) {
      return String(html || "").replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/h[1-6]>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    }
    const WIKILINK_RE = /\[\[([^\[\]|#]+)(?:#([^\[\]|]+))?(?:\|([^\[\]]+))?\]\]/g;
    const TAG_RE = /(?:^|\s)#([\p{L}\p{N}_\-/]+)/gu;
    function parseLinks(text) {
      const plain = stripHtml(text);
      const links = [];
      for (const m of plain.matchAll(WIKILINK_RE)) {
        links.push({
          target: m[1].trim(),
          heading: (m[2] || "").trim() || null,
          label: (m[3] || m[1]).trim()
        });
      }
      const tags = [];
      for (const m of plain.matchAll(TAG_RE)) {
        const t = m[1].replace(/\/+$/, "");
        if (t && !/^\d+$/.test(t)) tags.push(t);
      }
      return { links, tags: [...new Set(tags)] };
    }
    const ANCHOR_TYPES = [
      "note",
      "doc",
      "page",
      "slide",
      "highlight",
      "sheet",
      "ink",
      "anatomy",
      "card",
      "question",
      "mindnode"
    ];
    function anchorKey(a) {
      if (!a || !ANCHOR_TYPES.includes(a.type) || !a.id) return null;
      return a.type + ":" + a.id;
    }
    function validateAnchor(a) {
      const errs = [];
      if (!a || typeof a !== "object") return ["anchor not object"];
      if (!ANCHOR_TYPES.includes(a.type)) errs.push("bad type");
      if (!a.id || typeof a.id !== "string") errs.push("id required");
      if ((a.type === "page" || a.type === "slide" || a.type === "highlight" || a.type === "sheet" || a.type === "ink") && !a.docId) errs.push("docId required");
      if ((a.type === "page" || a.type === "slide") && !(Number.isInteger(a.page) && a.page >= 1)) errs.push("page>=1 required");
      if (a.type === "anatomy" && !a.structureId) errs.push("structureId required (BodyParts3D id, never guessed)");
      if (a.type === "card" && !a.cardId) errs.push("cardId required");
      return errs;
    }
    function buildTitleIndex(notes) {
      const idx = /* @__PURE__ */ new Map();
      for (const n of notes || []) {
        for (const name of [n.title, ...n.aliases || []]) {
          const k = norm(name);
          if (!k) continue;
          if (!idx.has(k)) idx.set(k, []);
          idx.get(k).push(n.id);
        }
      }
      return idx;
    }
    function resolveNoteLinks(notes) {
      const idx = buildTitleIndex(notes);
      const edges = [], unresolved = [], ambiguous = [];
      for (const n of notes || []) {
        const { links } = parseLinks((n.title || "") + "\n" + (n.body || ""));
        for (const l of links) {
          const hits = idx.get(norm(l.target)) || [];
          if (hits.length === 1) {
            if (hits[0] !== n.id) edges.push({
              from: "note:" + n.id,
              to: "note:" + hits[0],
              rel: "wikilink",
              heading: l.heading
            });
          } else if (hits.length === 0) unresolved.push({ from: n.id, target: l.target });
          else ambiguous.push({ from: n.id, target: l.target, candidates: hits });
        }
        if (n.documentId) edges.push({ from: "note:" + n.id, to: "doc:" + n.documentId, rel: "attached" });
        for (const a of n.anchors || []) {
          if (!validateAnchor(a).length)
            edges.push({ from: "note:" + n.id, to: anchorKey(a), rel: a.rel || "source", anchor: a });
        }
      }
      return { edges, unresolved, ambiguous };
    }
    function backlinks(edges) {
      const back = /* @__PURE__ */ new Map();
      for (const e of edges || []) {
        if (!back.has(e.to)) back.set(e.to, []);
        back.get(e.to).push(e);
      }
      return back;
    }
    function graphData(edges, focusKey, depth) {
      const adj = /* @__PURE__ */ new Map();
      const add = (a, b) => {
        if (!adj.has(a)) adj.set(a, /* @__PURE__ */ new Set());
        adj.get(a).add(b);
      };
      for (const e of edges || []) {
        add(e.from, e.to);
        add(e.to, e.from);
      }
      let keep = null;
      if (focusKey) {
        keep = /* @__PURE__ */ new Set([focusKey]);
        let frontier = [focusKey];
        for (let d = 0; d < (depth || 1); d++) {
          const next = [];
          for (const k of frontier) for (const nb of adj.get(k) || [])
            if (!keep.has(nb)) {
              keep.add(nb);
              next.push(nb);
            }
          frontier = next;
        }
      }
      const es = (edges || []).filter((e) => !keep || keep.has(e.from) && keep.has(e.to));
      const nodes = [...new Set(es.flatMap((e) => [e.from, e.to]))].map((k) => ({
        key: k,
        type: k.split(":")[0],
        id: k.slice(k.indexOf(":") + 1),
        degree: (adj.get(k) || /* @__PURE__ */ new Set()).size
      }));
      return { nodes, edges: es };
    }
    function searchItems(items, query, limit) {
      const raw = String(query || "").trim();
      const filters = { tag: null, type: null, subject: null };
      const terms = [];
      for (const tok of raw.split(/\s+/).filter(Boolean)) {
        const m = tok.match(/^(tag|type|subject):(.+)$/i);
        if (m) filters[m[1].toLowerCase()] = norm(m[2]);
        else terms.push(norm(tok));
      }
      const phrase = terms.join(" ");
      const out = [];
      for (const it of items || []) {
        if (filters.type && it.type !== filters.type) continue;
        if (filters.subject && norm(it.subjectId) !== filters.subject) continue;
        const tagsN = (it.tags || []).map(norm);
        if (filters.tag && !tagsN.some((t) => t === filters.tag || t.startsWith(filters.tag + "/"))) continue;
        const titleN = norm(it.title), textN = norm(it.text);
        let score = 0;
        if (phrase) {
          if (titleN.includes(phrase)) score += 100;
          if (textN.includes(phrase)) score += 40;
          for (const t of terms) {
            const vars = t.length > 4 && t.startsWith("\u0627\u0644") ? [t, t.slice(2)] : [t];
            const hit = (s) => vars.some((v) => s.includes(v));
            if (hit(titleN)) score += 25;
            else if (tagsN.some(hit)) score += 15;
            else if (hit(textN)) score += 8;
            else {
              score = -1;
              break;
            }
          }
          if (score <= 0) continue;
        }
        out.push({ ...it, score });
      }
      out.sort((a, b) => b.score - a.score || (b.updated || 0) - (a.updated || 0));
      return out.slice(0, limit || 50);
    }
    function collectSearchItems({ notes = [], documents = [], sheetsByDoc = {}, mindmaps = [] } = {}) {
      const items = [];
      for (const n of notes) items.push({
        key: "note:" + n.id,
        type: "note",
        id: n.id,
        title: n.title || "",
        text: stripHtml(n.body || ""),
        tags: n.tags || [],
        subjectId: n.subjectId || null,
        docId: n.documentId || null,
        updated: n.updated || 0
      });
      for (const d of documents) {
        for (const p of d.pageNotes || []) items.push({
          key: "page:" + p.id,
          type: "page",
          id: p.id,
          title: (d.name || "") + " \u2014 " + p.page,
          text: p.text || "",
          tags: p.tags || [],
          subjectId: d.subjectId || null,
          docId: d.id,
          page: p.page,
          updated: p.updated || 0
        });
        for (const hl of d.highlights || []) if (hl.text) items.push({
          key: "highlight:" + (hl.id || d.id + ":" + hl.page),
          type: "highlight",
          id: hl.id || null,
          title: (d.name || "") + " \u2014 " + hl.page,
          text: hl.text,
          tags: [],
          subjectId: d.subjectId || null,
          docId: d.id,
          page: hl.page,
          updated: 0
        });
        for (const sh of sheetsByDoc[d.id] || []) if ((sh.text || "").trim()) items.push({
          key: "sheet:" + sh.id,
          type: "sheet",
          id: sh.id,
          title: (d.name || "") + " \u2014 \u0648\u0631\u0642\u0629 \u0628\u0639\u062F " + (sh.after || 0),
          text: sh.text,
          tags: [],
          subjectId: d.subjectId || null,
          docId: d.id,
          page: sh.after || 0,
          updated: sh.created || 0
        });
      }
      for (const map of mindmaps) {
        const upd = map.updated || map.updatedAt || 0;
        if (map.nodes && typeof map.nodes === "object" && !Array.isArray(map.nodes)) {
          for (const node of Object.values(map.nodes)) {
            if (!node || !node.id) continue;
            items.push({
              key: "mindnode:" + map.id + ":" + node.id,
              type: "mindnode",
              id: node.id,
              title: map.title || "",
              text: [node.text, node.notes].filter(Boolean).join(" "),
              tags: [],
              subjectId: null,
              docId: null,
              mapId: map.id,
              updated: typeof upd === "number" ? upd : Date.parse(upd) || 0
            });
          }
        } else {
          const walk = (node) => {
            if (!node) return;
            items.push({
              key: "mindnode:" + map.id + ":" + node.id,
              type: "mindnode",
              id: node.id,
              title: map.title || "",
              text: [node.text, node.desc, node.notes].filter(Boolean).join(" "),
              tags: [],
              subjectId: null,
              docId: null,
              mapId: map.id,
              updated: typeof upd === "number" ? upd : Date.parse(upd) || 0
            });
            (node.children || []).forEach(walk);
          };
          walk(map.root || map.tree || null);
        }
      }
      return items;
    }
    function yamlEsc(s) {
      return '"' + String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
    }
    function noteToMarkdown(n, ctx) {
      ctx = ctx || {};
      const fm = [
        "---",
        "id: " + yamlEsc(n.id),
        "title: " + yamlEsc(n.title || ""),
        "created: " + new Date(n.created || Date.now()).toISOString(),
        "updated: " + new Date(n.updated || Date.now()).toISOString()
      ];
      if ((n.tags || []).length) fm.push("tags: [" + n.tags.map(yamlEsc).join(", ") + "]");
      if ((n.aliases || []).length) fm.push("aliases: [" + n.aliases.map(yamlEsc).join(", ") + "]");
      if (ctx.subjectName) fm.push("subject: " + yamlEsc(ctx.subjectName));
      if (n.folder || n.folderId) fm.push("folder: " + yamlEsc(n.folder || n.folderId));
      if (n.pinned) fm.push("pinned: true");
      if (n.documentId) fm.push("source_document: " + yamlEsc("doc:" + n.documentId));
      for (const a of n.anchors || []) if (!validateAnchor(a).length)
        fm.push("source_" + a.type + ": " + yamlEsc(anchorKey(a) + (a.page ? " p." + a.page : "") + (a.structureId ? " " + a.structureId : "")));
      fm.push("---", "");
      const body = stripHtml(String(n.body || "").replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi, (m, lv, tx) => "\n" + "#".repeat(+lv) + " " + tx + "\n").replace(/<(b|strong)>(.*?)<\/\1>/gi, "**$2**").replace(/<(i|em)>(.*?)<\/\2>/gi, "*$2*").replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n"));
      return fm.join("\n") + "# " + (n.title || "\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646") + "\n\n" + body.trim() + "\n";
    }
    const TEMPLATES = {
      lecture: {
        name: "\u0645\u062D\u0627\u0636\u0631\u0629",
        tags: ["\u0645\u062D\u0627\u0636\u0631\u0629"],
        body: "<h2>\u0627\u0644\u0623\u0647\u062F\u0627\u0641</h2><p></p><h2>\u0627\u0644\u0646\u0642\u0627\u0637 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629</h2><p></p><h2>\u0623\u0645\u062B\u0644\u0629 \u0633\u0631\u064A\u0631\u064A\u0629</h2><p></p><h2>\u0623\u0633\u0626\u0644\u0629 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629</h2><p></p>"
      },
      anatomy: {
        name: "\u0628\u0646\u064A\u0629 \u062A\u0634\u0631\u064A\u062D\u064A\u0629",
        tags: ["\u062A\u0634\u0631\u064A\u062D"],
        body: "<h2>\u0627\u0644\u0627\u0633\u0645 \u0648\u0627\u0644\u0645\u0648\u0642\u0639</h2><p></p><h2>\u0627\u0644\u0645\u0646\u0634\u0623 \u0648\u0627\u0644\u0645\u0631\u062A\u0643\u0632</h2><p></p><h2>\u0627\u0644\u062A\u063A\u0630\u064A\u0629 \u0627\u0644\u062F\u0645\u0648\u064A\u0629 \u0648\u0627\u0644\u0639\u0635\u0628\u064A\u0629</h2><p></p><h2>\u0627\u0644\u0648\u0638\u064A\u0641\u0629</h2><p></p><h2>\u0627\u0644\u0623\u0647\u0645\u064A\u0629 \u0627\u0644\u0633\u0631\u064A\u0631\u064A\u0629</h2><p></p>"
      },
      compare: {
        name: "\u0645\u0642\u0627\u0631\u0646\u0629",
        tags: ["\u0645\u0642\u0627\u0631\u0646\u0629"],
        body: "<h2>\u0648\u062C\u0647 \u0627\u0644\u0645\u0642\u0627\u0631\u0646\u0629</h2><p></p><h2>\u0623\u0648\u062C\u0647 \u0627\u0644\u0634\u0628\u0647</h2><p></p><h2>\u0623\u0648\u062C\u0647 \u0627\u0644\u0627\u062E\u062A\u0644\u0627\u0641</h2><p></p><h2>\u062E\u0644\u0627\u0635\u0629 \u0644\u0644\u0627\u0645\u062A\u062D\u0627\u0646</h2><p></p>"
      },
      revision: {
        name: "\u0645\u0631\u0627\u062C\u0639\u0629 \u0633\u0631\u064A\u0639\u0629",
        tags: ["\u0645\u0631\u0627\u062C\u0639\u0629"],
        body: "<h2>\u0623\u0647\u0645 \u0665 \u0646\u0642\u0627\u0637</h2><p></p><h2>\u0623\u062E\u0637\u0627\u0626\u064A \u0627\u0644\u0633\u0627\u0628\u0642\u0629</h2><p></p><h2>\u0631\u0648\u0627\u0628\u0637</h2><p></p>"
      }
    };
    function planMigration({ notes = [], documents = [], sheetsByDoc = {}, mindmaps = [] } = {}) {
      const { edges, unresolved, ambiguous } = resolveNoteLinks(notes);
      const items = collectSearchItems({ notes, documents, sheetsByDoc, mindmaps });
      const counts = {};
      for (const it of items) counts[it.type] = (counts[it.type] || 0) + 1;
      return {
        dryRun: true,
        writes: 0,
        newStore: {
          name: "links",
          keyPath: "id",
          indexes: [["from", "from"], ["to", "to"], ["rel", "rel"]]
        },
        noteFieldsToAdd: ["folderId", "pinned", "archived", "aliases", "anchors", "templateId"],
        searchableCounts: counts,
        edges: edges.length,
        unresolved,
        ambiguous,
        warnings: [
          "pageNotes/sheets become searchable + linkable in place; no record is moved or rewritten",
          "ambiguous wikilinks are listed for Fariss to pick; never auto-resolved",
          "private-sheet derivatives (lower-private-sheet-v1) stay excluded from backup/export"
        ]
      };
    }
    function noteFolder(n) {
      return String(n && (n.folder || n.folderId) || "").trim();
    }
    function isTrashed(n) {
      return !!(n && n.trashedAt);
    }
    function foldersOf(notes) {
      return [...new Set((notes || []).filter((n) => !isTrashed(n)).map(noteFolder).filter(Boolean))].sort();
    }
    function filterNotes(notes, opts) {
      opts = opts || {};
      return (notes || []).filter((n) => opts.trash ? isTrashed(n) : !isTrashed(n)).filter((n) => !opts.folder || noteFolder(n) === opts.folder).slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updated || 0) - (a.updated || 0));
    }
    function suggestLinks(notes, query, excludeId, limit) {
      const q = norm(query);
      const out = [];
      for (const n of notes || []) {
        if (!n || n.id === excludeId || isTrashed(n) || !(n.title || "").trim()) continue;
        const names = [n.title, ...n.aliases || []];
        let score = -1;
        for (const name of names) {
          const nn = norm(name);
          if (!q) score = Math.max(score, 10);
          else if (nn.startsWith(q)) score = Math.max(score, 100 - nn.length / 100);
          else if (nn.includes(q)) score = Math.max(score, 50);
        }
        if (score >= 0) out.push({
          id: n.id,
          title: n.title,
          folder: noteFolder(n),
          pinned: !!n.pinned,
          score: score + (n.pinned ? 5 : 0),
          updated: n.updated || 0
        });
      }
      out.sort((a, b) => b.score - a.score || b.updated - a.updated);
      return out.slice(0, limit || 8);
    }
    function graphLayout(edges, focusKey, depth, w, h) {
      const g = graphData(edges, focusKey, depth || 2);
      const cx = (w || 320) / 2, cy = (h || 220) / 2;
      const adj = /* @__PURE__ */ new Map();
      for (const e of g.edges) {
        if (!adj.has(e.from)) adj.set(e.from, []);
        adj.get(e.from).push(e.to);
        if (!adj.has(e.to)) adj.set(e.to, []);
        adj.get(e.to).push(e.from);
      }
      const dist = /* @__PURE__ */ new Map();
      if (focusKey) {
        dist.set(focusKey, 0);
        let fr = [focusKey];
        while (fr.length) {
          const nx = [];
          for (const k of fr) for (const nb of adj.get(k) || [])
            if (!dist.has(nb)) {
              dist.set(nb, dist.get(k) + 1);
              nx.push(nb);
            }
          fr = nx;
        }
      }
      const rings = /* @__PURE__ */ new Map();
      for (const n of g.nodes) {
        const d = dist.has(n.key) ? dist.get(n.key) : 1;
        if (!rings.has(d)) rings.set(d, []);
        rings.get(d).push(n);
      }
      const R = Math.min(cx, cy) - 26;
      for (const [d, list] of rings) list.forEach((n, i) => {
        if (d === 0) {
          n.x = cx;
          n.y = cy;
        } else {
          const a = i / Math.max(1, list.length) * Math.PI * 2 - Math.PI / 2;
          const r = R * Math.min(1, d / Math.max(1, depth || 2));
          n.x = cx + Math.cos(a) * r;
          n.y = cy + Math.sin(a) * r;
        }
        n.r = n.key === focusKey ? 9 : 5 + Math.min(5, n.degree);
      });
      return g;
    }
    function notesBackupFilter(stores) {
      const out = {};
      for (const [k, rows] of Object.entries(stores || {})) out[k] = (rows || []).slice();
      if (out.documents) out.documents = out.documents.filter((d) => d && (d.kind === "note" || d.pageNotes && d.pageNotes.length || d.highlights && d.highlights.length));
      if (out.stats) out.stats = out.stats.filter((r) => /^(ink|sheets):/.test(String(r && r.key || "")) && !String(r && r.key || "").includes("lower-private-sheet-v1"));
      return out;
    }
    const api = {
      norm,
      stripHtml,
      parseLinks,
      ANCHOR_TYPES,
      anchorKey,
      validateAnchor,
      buildTitleIndex,
      resolveNoteLinks,
      backlinks,
      graphData,
      searchItems,
      collectSearchItems,
      noteToMarkdown,
      TEMPLATES,
      planMigration,
      noteFolder,
      isTrashed,
      foldersOf,
      filterNotes,
      suggestLinks,
      graphLayout,
      notesBackupFilter
    };
    globalThis.ApexNotesLinks = api;
  })();
  (function() {
    "use strict";
    function decimate(pts, minDist) {
      const md = minDist == null ? 8e-4 : minDist, out = [];
      for (const p of pts || []) {
        const l = out[out.length - 1];
        if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) >= md) out.push(p);
      }
      const last = (pts || [])[(pts || []).length - 1];
      if (last && out[out.length - 1] !== last) out.push(last);
      return out;
    }
    function smooth(pts) {
      if (!pts || pts.length < 3) return (pts || []).slice();
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], pr = a[2] != null && b[2] != null;
        const q = [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25];
        const r = [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75];
        if (pr) {
          q.push(a[2] * 0.75 + b[2] * 0.25);
          r.push(a[2] * 0.25 + b[2] * 0.75);
        }
        out.push(q, r);
      }
      out.push(pts[pts.length - 1]);
      return out;
    }
    function pressureWidth(size, pressure, tool) {
      const base = Math.max(0.5, Number(size) || 3);
      if (tool === "highlighter" || tool === "eraser") return base;
      const p = pressure == null || !(pressure > 0) ? 0.5 : Math.min(1, pressure);
      return base * (0.45 + 1.1 * p);
    }
    function createHistory(limit) {
      const cap = limit || 60;
      let past = [], future = [];
      return {
        push(state) {
          past.push(state);
          if (past.length > cap) past.shift();
          future = [];
        },
        undo(cur) {
          if (!past.length) return null;
          future.push(cur);
          return past.pop();
        },
        redo(cur) {
          if (!future.length) return null;
          past.push(cur);
          return future.pop();
        },
        canUndo: () => past.length > 0,
        canRedo: () => future.length > 0,
        clear() {
          past = [];
          future = [];
        }
      };
    }
    function frameMeter() {
      let ema = 0, n = 0, max = 0;
      return {
        sample(ms) {
          n++;
          max = Math.max(max, ms);
          ema = n === 1 ? ms : ema * 0.85 + ms * 0.15;
        },
        stats: () => ({ frames: n, emaMs: +ema.toFixed(3), maxMs: +max.toFixed(3) })
      };
    }
    globalThis.ApexPenLogic = { decimate, smooth, pressureWidth, createHistory, frameMeter };
  })();
  (function(global) {
    "use strict";
    var DAY = 864e5;
    function parseSearch(q) {
      var terms = [], errors = [], s = String(q || "").trim(), i = 0;
      while (i < s.length) {
        while (i < s.length && /\s/.test(s[i])) i++;
        if (i >= s.length) break;
        var neg = false;
        if (s[i] === "-") {
          neg = true;
          i++;
        }
        var tok = "";
        if (s[i] === '"') {
          i++;
          while (i < s.length && s[i] !== '"') tok += s[i++];
          i++;
          terms.push({ kind: "text", value: tok.toLowerCase(), neg });
          continue;
        }
        while (i < s.length && !/\s/.test(s[i])) tok += s[i++];
        var m;
        if (m = tok.match(/^tag:(.+)$/i)) terms.push({ kind: "tag", value: m[1].toLowerCase(), neg });
        else if (m = tok.match(/^deck:(.+)$/i)) terms.push({ kind: "deck", value: m[1].toLowerCase(), neg });
        else if (m = tok.match(/^is:(\w+)$/i)) {
          var v = m[1].toLowerCase();
          if (["new", "learning", "review", "relearning", "due", "suspended", "buried", "leech"].indexOf(v) < 0) errors.push("is:" + v);
          else terms.push({ kind: "is", value: v, neg });
        } else if (m = tok.match(/^prop:(ivl|lapses|reps)(>=|<=|>|<|=)(\d+(?:\.\d+)?)$/i)) {
          terms.push({ kind: "prop", field: m[1].toLowerCase(), op: m[2], value: Number(m[3]), neg });
        } else if (/^(is|prop):/i.test(tok)) errors.push(tok);
        else terms.push({ kind: "text", value: tok.toLowerCase(), neg });
      }
      return { terms, errors };
    }
    var strip = function(x) {
      return String(x || "").replace(/<[^>]*>/g, " ");
    };
    function cardText(c) {
      return strip(Object.values(c.fields || {}).filter(function(v) {
        return typeof v === "string";
      }).join(" ")).toLowerCase();
    }
    function matchTerm(c, t, now, deckName) {
      var hit;
      if (t.kind === "text") hit = cardText(c).indexOf(t.value) >= 0 || (c.tags || []).join(" ").toLowerCase().indexOf(t.value) >= 0;
      else if (t.kind === "tag") hit = (c.tags || []).some(function(x) {
        return String(x).toLowerCase() === t.value || String(x).toLowerCase().indexOf(t.value + "::") === 0;
      });
      else if (t.kind === "deck") hit = String(deckName || "").toLowerCase().indexOf(t.value) >= 0;
      else if (t.kind === "is") {
        if (t.value === "due") hit = !c.suspended && c.state !== "new" && c.due <= now;
        else if (t.value === "suspended") hit = !!c.suspended;
        else if (t.value === "buried") hit = !!(c.buriedUntil && c.buriedUntil > now);
        else if (t.value === "leech") hit = (c.lapses || 0) >= 8;
        else hit = c.state === t.value;
      } else {
        var cur = t.field === "ivl" ? c.interval || 0 : t.field === "lapses" ? c.lapses || 0 : c.reps || 0;
        hit = t.op === ">=" ? cur >= t.value : t.op === "<=" ? cur <= t.value : t.op === ">" ? cur > t.value : t.op === "<" ? cur < t.value : cur === t.value;
      }
      return t.neg ? !hit : hit;
    }
    function searchCards(cards, q, opts) {
      opts = opts || {};
      var now = opts.now || Date.now(), names = opts.deckNames || {};
      var parsed = parseSearch(q);
      var list = cards.filter(function(c) {
        return parsed.terms.every(function(t) {
          return matchTerm(c, t, now, names[c.deckId]);
        });
      });
      return { list, errors: parsed.errors };
    }
    function retentionStats(reviews, opts) {
      opts = opts || {};
      var now = opts.now || Date.now(), days = opts.days || 30;
      var from = now - days * DAY;
      var buckets = { young: { pass: 0, total: 0 }, mature: { pass: 0, total: 0 }, learning: { pass: 0, total: 0 } };
      var buttons = { again: 0, hard: 0, good: 0, easy: 0 };
      reviews.forEach(function(r) {
        if (!r || r.ts < from || r.ts > now || r.imported) return;
        var name = r.rating === 1 ? "again" : r.rating === 2 ? "hard" : r.rating === 3 ? "good" : r.rating === 4 ? "easy" : null;
        if (name) buttons[name]++;
        var b = r.prevState === "review" ? (r.prevInterval || 0) >= 21 ? buckets.mature : buckets.young : r.prevState === "learning" || r.prevState === "relearning" ? buckets.learning : null;
        if (b) {
          b.total++;
          if (r.rating > 1) b.pass++;
        }
      });
      var rate = function(b) {
        return b.total ? b.pass / b.total : null;
      };
      var all = { pass: buckets.young.pass + buckets.mature.pass, total: buckets.young.total + buckets.mature.total };
      return {
        days,
        buttons,
        young: { rate: rate(buckets.young), total: buckets.young.total },
        mature: { rate: rate(buckets.mature), total: buckets.mature.total },
        learning: { rate: rate(buckets.learning), total: buckets.learning.total },
        overall: { rate: rate(all), total: all.total }
      };
    }
    function futureDue(cards, opts) {
      opts = opts || {};
      var now = opts.now || Date.now(), days = opts.days || 30;
      var sod = new Date(now);
      sod.setHours(0, 0, 0, 0);
      var out = new Array(days).fill(0), overdue = 0, news = 0;
      cards.forEach(function(c) {
        if (c.suspended) return;
        if (c.state === "new") {
          news++;
          return;
        }
        var d = Math.floor((c.due - sod.getTime()) / DAY);
        if (d < 0) overdue++;
        else if (d < days) out[d]++;
      });
      if (days > 0) out[0] += overdue;
      return { perDay: out, overdue, newCards: news, total: out.reduce(function(a, b) {
        return a + b;
      }, 0) };
    }
    function simulateWorkload(opts) {
      opts = opts || {};
      var newPerDay = Math.max(0, opts.newPerDay || 0);
      var retention = Math.min(0.99, Math.max(0.5, opts.desiredRetention || 0.9));
      var days = opts.days || 90, base = opts.basePerDay || 0;
      var lifetime = 1 / (1 - retention);
      var series = [];
      for (var t = 0; t < days; t++) {
        var ramp = 1 - Math.exp(-(t + 1) / 45);
        series.push(Math.round(base + newPerDay * lifetime * ramp * 0.55));
      }
      return { series, steadyStatePerDay: Math.round(base + newPerDay * lifetime * 0.55), estimate: true };
    }
    function siblingsToBury(cards, answered, opts) {
      opts = opts || {};
      if (!answered || !answered.noteId) return [];
      var buryNew = opts.buryNew !== false, buryReview = opts.buryReview !== false;
      return cards.filter(function(c) {
        if (c.id === answered.id || c.noteId !== answered.noteId || c.suspended) return false;
        if (c.state === "new") return buryNew;
        return buryReview;
      }).map(function(c) {
        return c.id;
      });
    }
    function normalizeAnswer(s) {
      return String(s || "").toLowerCase().replace(/[ً-ٰٟ]/g, "").replace(/ـ/g, "").replace(/[إأآ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
    }
    function levenshtein(a, b) {
      var m = a.length, n = b.length;
      if (!m) return n;
      if (!n) return m;
      var prev = [], cur = [], i, j;
      for (j = 0; j <= n; j++) prev[j] = j;
      for (i = 1; i <= m; i++) {
        cur[0] = i;
        for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        var tmp = prev;
        prev = cur;
        cur = tmp;
      }
      return prev[n];
    }
    function gradeTyped(typed, expected) {
      var a = normalizeAnswer(typed), b = normalizeAnswer(expected);
      if (!a) return { verdict: "empty", ratio: 0 };
      if (a === b) return { verdict: "correct", ratio: 1 };
      var ratio = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
      return { verdict: ratio >= 0.85 ? "close" : "wrong", ratio: Math.round(ratio * 1e3) / 1e3 };
    }
    function calibrationReport(reviews, opts) {
      opts = opts || {};
      var desired = opts.desiredRetention || 0.9;
      var usable = reviews.filter(function(r) {
        return r && !r.imported && r.prevState === "review" && r.rating >= 1 && r.rating <= 4;
      });
      var stats = retentionStats(reviews, { days: opts.days || 90, now: opts.now });
      var observed = stats.overall.rate;
      return {
        usableReviews: usable.length,
        optimizerReady: usable.length >= 400,
        /* Anki guidance: ~400+ reviews minimum, more is better */
        desiredRetention: desired,
        observedRetention: observed,
        gap: observed == null ? null : Math.round((observed - desired) * 1e3) / 1e3,
        advice: usable.length < 400 ? "not-enough-data: keep default FSRS-6 weights" : observed != null && Math.abs(observed - desired) > 0.03 ? "consider-optimizer-or-adjust-desired-retention" : "calibrated: no change needed"
      };
    }
    var api = {
      parseSearch,
      searchCards,
      retentionStats,
      futureDue,
      simulateWorkload,
      siblingsToBury,
      normalizeAnswer,
      gradeTyped,
      calibrationReport
    };
    if (global) global.ApexAnkiParity = api;
    return api;
  })(typeof globalThis !== "undefined" ? globalThis : null);
  var ApexOcclusion = /* @__PURE__ */ (function() {
    var MAX_RECTS = 60;
    var esc = function(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    var clamp01 = function(v) {
      v = Number(v);
      return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
    };
    function normRect(r, i) {
      if (!r || typeof r !== "object") return null;
      var x = clamp01(r.x), y = clamp01(r.y);
      var w = Math.min(1 - x, Math.max(5e-3, Number(r.w) || 0));
      var h = Math.min(1 - y, Math.max(5e-3, Number(r.h) || 0));
      if (!(w > 0) || !(h > 0)) return null;
      return { id: String(r.id || "r" + (i + 1)), x, y, w, h, label: String(r.label || "").slice(0, 200) };
    }
    function normRects(rects) {
      var seen = {}, out = [];
      (Array.isArray(rects) ? rects : []).slice(0, MAX_RECTS).forEach(function(r, i) {
        var n = normRect(r, i);
        if (!n) return;
        if (seen[n.id]) n.id = n.id + "_" + i;
        seen[n.id] = 1;
        out.push(n);
      });
      return out;
    }
    function validImageUri(u) {
      return typeof u === "string" && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u) && u.length <= 8 * 1024 * 1024;
    }
    function validatePayload(raw) {
      var errs = [];
      if (!raw || typeof raw !== "object") return { ok: false, errors: ["not an object"] };
      var p = raw.kind === "apex-occlusion" ? raw : raw.occlusion ? Object.assign({}, raw.occlusion, raw) : raw;
      var image = p.image || p.imageUri || "";
      if (!validImageUri(image)) errs.push("image: data URI (jpeg/png/webp/gif, <=8MB) required");
      var rects = normRects(p.rects);
      if (!rects.length) errs.push("rects: at least one mask rectangle required");
      var mode = p.mode === "hide-one" ? "hide-one" : "hide-all";
      var src = p.source && typeof p.source === "object" ? p.source : {};
      var out = {
        kind: "apex-occlusion",
        version: 1,
        title: String(p.title || "").slice(0, 200),
        prompt: String(p.prompt || p.front || "").slice(0, 2e3),
        extra: String(p.extra || p.back || "").slice(0, 5e3),
        deckName: String(p.deckName || "").slice(0, 120),
        tags: (Array.isArray(p.tags) ? p.tags : []).map(function(x) {
          return String(x).slice(0, 60);
        }).filter(Boolean).slice(0, 30),
        mode,
        image,
        imgW: Math.max(1, Math.min(2e4, Number(p.imgW) || 1e3)),
        imgH: Math.max(1, Math.min(2e4, Number(p.imgH) || 750)),
        rects,
        typeIn: p.typeIn ? 1 : 0,
        source: {
          docId: src.docId ? String(src.docId).slice(0, 120) : null,
          page: Number.isInteger(src.page) && src.page >= 1 ? src.page : null,
          label: String(src.label || "").slice(0, 300),
          structure: String(src.structure || "").slice(0, 200)
        }
      };
      return { ok: !errs.length, errors: errs, payload: out };
    }
    function expandPayload(payload, opts) {
      opts = opts || {};
      var v = validatePayload(payload);
      if (!v.ok) throw new Error(v.errors.join("; "));
      var p = v.payload, now = opts.now || Date.now();
      var noteId = opts.noteId || "note_occ_" + now.toString(36);
      return p.rects.map(function(r, i) {
        return {
          id: opts.idFor ? opts.idFor(i, r) : "card_occ_" + now.toString(36) + "_" + i,
          deckId: opts.deckId,
          noteId,
          guid: noteId,
          ord: i,
          type: "occlusion",
          fields: {
            front: p.prompt,
            back: p.extra,
            typeIn: p.typeIn,
            occlusion: { v: 1, image: p.image, imgW: p.imgW, imgH: p.imgH, mode: p.mode, rects: p.rects, target: r.id, source: p.source }
          },
          tags: p.tags.slice(),
          created: now,
          updated: now,
          state: "new",
          step: 0,
          due: now,
          interval: 0,
          ease: 2500,
          reps: 0,
          lapses: 0
        };
      });
    }
    function payloadFromCards(cards, deckName) {
      var list = (cards || []).filter(function(c) {
        return c && c.type === "occlusion" && c.fields && c.fields.occlusion;
      }).sort(function(a, b) {
        return (a.ord || 0) - (b.ord || 0);
      });
      if (!list.length) return null;
      var f = list[0].fields, o = f.occlusion;
      return {
        kind: "apex-occlusion",
        version: 1,
        title: "",
        prompt: f.front || "",
        extra: f.back || "",
        deckName: deckName || "",
        tags: list[0].tags || [],
        mode: o.mode,
        image: o.image,
        imgW: o.imgW,
        imgH: o.imgH,
        rects: o.rects,
        typeIn: f.typeIn ? 1 : 0,
        source: o.source || {}
      };
    }
    function renderHtml(card, revealed) {
      var f = card && card.fields || {}, o = f.occlusion || {};
      var rects = normRects(o.rects);
      if (!validImageUri(o.image || "") || !rects.length) return { question: esc(f.front || ""), answer: esc(f.back || "") };
      var W = 1e3, H = Math.max(50, Math.round(1e3 * (Number(o.imgH) || 750) / (Number(o.imgW) || 1e3)));
      var mode = o.mode === "hide-one" ? "hide-one" : "hide-all";
      var svgRects = rects.map(function(r) {
        var isTarget = r.id === o.target;
        var masked = revealed ? !isTarget && mode === "hide-all" : mode === "hide-all" || isTarget;
        if (!masked && !isTarget) return "";
        if (!masked && isTarget)
          return '<rect x="' + r.x * W + '" y="' + r.y * H + '" width="' + r.w * W + '" height="' + r.h * H + '" fill="none" stroke="#22c55e" stroke-width="4" rx="6"/>';
        var fill = isTarget ? "#7c3aed" : "#1f2430";
        var stroke = isTarget ? "#c4b5fd" : "#4b5563";
        var label = isTarget ? '<text x="' + (r.x + r.w / 2) * W + '" y="' + (r.y + r.h / 2) * H + '" fill="#ffffff" font-size="34" text-anchor="middle">\u061F</text>' : "";
        return '<rect x="' + r.x * W + '" y="' + r.y * H + '" width="' + r.w * W + '" height="' + r.h * H + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3" rx="6" opacity="0.97"/>' + label;
      }).join("");
      var fig = '<div class="apex-occ-wrap"><img src="' + o.image + '" alt=""><svg class="apex-occ-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="occlusion">' + svgRects + "</svg></div>";
      var target = rects.filter(function(r) {
        return r.id === o.target;
      })[0];
      var prompt = f.front ? '<div class="apex-occ-prompt">' + f.front + "</div>" : "";
      var answerLabel = target && target.label ? '<div class="apex-occ-label"><b>' + esc(target.label) + "</b></div>" : "";
      return {
        question: prompt + fig,
        answer: answerLabel + fig + (f.back ? '<div class="muted small mt-s">' + f.back + "</div>" : "")
      };
    }
    function expectedAnswer(card) {
      var f = card && card.fields || {};
      if (card && card.type === "occlusion" && f.occlusion) {
        var t = normRects(f.occlusion.rects).filter(function(r) {
          return r.id === f.occlusion.target;
        })[0];
        return t ? t.label : "";
      }
      if (card && card.type === "cloze") {
        var re = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g, m;
        while (m = re.exec(f.cloze || f.front || "")) if (Number(m[1]) === (card.ord || 1)) return m[2].replace(/<[^>]*>/g, "");
        return "";
      }
      return String(f.back || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    }
    return {
      MAX_RECTS,
      normRect,
      normRects,
      validImageUri,
      validatePayload,
      expandPayload,
      payloadFromCards,
      renderHtml,
      expectedAnswer
    };
  })();
  if (typeof globalThis !== "undefined") globalThis.ApexOcclusion = ApexOcclusion;
  var ApexParity = (function() {
    var inBrowser = typeof window !== "undefined" && typeof document !== "undefined";
    var L = function(a, e) {
      return inBrowser && document.documentElement.lang === "en" ? e : a;
    };
    var esc = function(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    function injectCss() {
      if (!inBrowser || document.getElementById("apex-parity-css")) return;
      var st = document.createElement("style");
      st.id = "apex-parity-css";
      st.textContent = [
        ".apex-occ-wrap{position:relative;display:block;max-width:760px;margin:0 auto;line-height:0}",
        ".apex-occ-wrap img{width:100%;height:auto;display:block;border-radius:12px}",
        ".apex-occ-svg{position:absolute;inset:0;width:100%;height:100%}",
        ".apex-occ-prompt{max-width:760px;margin:0 auto 10px;text-align:center}",
        ".apex-occ-label{max-width:760px;margin:0 auto 10px;text-align:center;font-size:1.15rem}",
        ".apex-typein{max-width:760px;margin:14px auto 0;text-align:center}",
        ".apex-typein input{width:100%;min-height:52px;font-size:1.05rem;text-align:center;border-radius:12px;padding:8px 12px;box-sizing:border-box}",
        ".apex-occ-studio{position:fixed;inset:0;z-index:100001;background:#101014;color:#f2f2f2;display:flex;flex-direction:column}",
        ".apex-occ-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;background:#17171c}",
        ".apex-occ-bar button{min-height:40px;border-radius:10px;border:1px solid #333;background:#23232a;color:#f2f2f2;padding:6px 12px;font-size:.95rem;cursor:pointer}",
        ".apex-occ-bar button.primary{background:#7c3aed;border-color:#7c3aed;font-weight:700}",
        ".apex-occ-bar button.on{background:#7c3aed}",
        ".apex-occ-main{flex:1;overflow:auto;padding:10px}",
        ".apex-occ-stage{position:relative;max-width:980px;margin:0 auto;touch-action:none;user-select:none;-webkit-user-select:none}",
        ".apex-occ-stage img{width:100%;height:auto;display:block;border-radius:12px;pointer-events:none}",
        ".apex-occ-rect{position:absolute;background:rgba(31,36,48,.96);border:2px solid #8b93a7;border-radius:6px;box-sizing:border-box;cursor:move}",
        ".apex-occ-rect.sel{border-color:#c4b5fd;background:rgba(124,58,237,.92)}",
        ".apex-occ-rect .tag{position:absolute;top:2px;inset-inline-start:4px;font-size:12px;color:#fff;pointer-events:none;max-width:92%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}",
        ".apex-occ-rect .handle{position:absolute;width:26px;height:26px;inset-inline-end:-8px;bottom:-8px;background:#c4b5fd;border-radius:50%;cursor:nwse-resize;touch-action:none}",
        ".apex-occ-form{max-width:980px;margin:12px auto 0;display:grid;gap:8px}",
        ".apex-occ-form label{font-size:.9rem;color:#c9c9d4;display:grid;gap:4px}",
        ".apex-occ-form input,.apex-occ-form select,.apex-occ-form textarea{min-height:44px;border-radius:10px;border:1px solid #333;background:#1c1c22;color:#f2f2f2;padding:8px 10px;font-size:1rem;box-sizing:border-box;width:100%}",
        ".apex-occ-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(max-width:640px){.apex-occ-grid2{grid-template-columns:1fr}}",
        ".apex-note-links{margin-top:12px}.apex-note-links button{margin:2px}",
        ".apex-graph{width:100%;height:240px;display:block;border-radius:12px;background:rgba(127,127,127,.08);touch-action:manipulation}",
        ".apex-link-ac{position:fixed;z-index:100002;min-width:220px;max-width:min(340px,92vw);max-height:46dvh;overflow:auto;background:var(--card-bg,#fff);color:var(--text,#111);border:1px solid var(--border,#ddd);border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,.28);padding:6px}",
        ".apex-link-ac button{display:flex;width:100%;min-height:44px;align-items:center;gap:8px;border:0;background:none;color:inherit;font:inherit;text-align:start;padding:8px 10px;border-radius:10px;cursor:pointer}",
        ".apex-link-ac button.on,.apex-link-ac button:hover{background:rgba(124,58,237,.14)}"
      ].join("\n");
      document.head.appendChild(st);
    }
    if (inBrowser) injectCss();
    function db() {
      return window.__r("js/database/db.js");
    }
    function toast(msg, kind) {
      try {
        window.__r("js/components/ui.js").toast(msg, kind);
      } catch (e) {
      }
    }
    function download(name, blob) {
      var u = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = u;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(function() {
        URL.revokeObjectURL(u);
      }, 4e3);
    }
    function statsCard(h, cards, reviews, opts) {
      opts = opts || {};
      var A = globalThis.ApexAnkiParity;
      if (!A || !h) return null;
      var now = Date.now();
      var ret = A.retentionStats(reviews || [], { now, days: 30 });
      var fut = A.futureDue(cards || [], { now, days: 30 });
      var desired = Number(typeof localStorage !== "undefined" && localStorage.getItem("apex_desired_retention") || 0.9);
      var sim = A.simulateWorkload({ newPerDay: opts.newPerDay || 20, desiredRetention: desired, days: 90, basePerDay: fut.perDay[0] || 0 });
      var cal = A.calibrationReport(reviews || [], { desiredRetention: desired, now });
      var pct = function(r) {
        return r == null ? "\u2014" : Math.round(r * 100) + "%";
      };
      var stat = function(v, l) {
        return h("div", { class: "stat" }, h("b", null, v), h("span", null, l));
      };
      var advice = cal.advice === "not-enough-data: keep default FSRS-6 weights" ? L("\u0627\u0644\u0645\u0639\u0627\u064A\u0631\u0629 \u0627\u0644\u0634\u062E\u0635\u064A\u0629 \u062A\u062D\u062A\u0627\u062C \u0664\u0660\u0660 \u0645\u0631\u0627\u062C\u0639\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644 (\u0639\u0646\u062F\u0643 " + cal.usableReviews + ") \u2014 \u0627\u0644\u0623\u0648\u0632\u0627\u0646 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629 \u062A\u0628\u0642\u0649.", "Personal calibration needs 400+ reviews (you have " + cal.usableReviews + ") \u2014 default weights stay.") : cal.advice === "calibrated: no change needed" ? L("\u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0627\u0644\u0645\u0634\u0627\u0647\u062F \u0642\u0631\u064A\u0628 \u0645\u0646 \u0627\u0644\u0645\u0631\u063A\u0648\u0628 \u2014 \u0644\u0627 \u062A\u063A\u064A\u064A\u0631 \u0645\u0637\u0644\u0648\u0628.", "Observed retention is near desired \u2014 no change needed.") : L("\u0641\u062C\u0648\u0629 \u0628\u064A\u0646 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0627\u0644\u0645\u0634\u0627\u0647\u062F \u0648\u0627\u0644\u0645\u0631\u063A\u0648\u0628 \u2014 \u0641\u0643\u0651\u0631 \u0641\u064A \u0636\u0628\u0637 \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0638 \u0627\u0644\u0645\u0631\u063A\u0648\u0628.", "Observed vs desired retention gap \u2014 consider adjusting desired retention.");
      return h(
        "div",
        { class: "card mt", id: "apex-parity-stats" },
        h("h3", { class: "mb" }, L("\u0627\u062D\u062A\u0641\u0627\u0638 \u062D\u0642\u064A\u0642\u064A \u0648\u062A\u0648\u0642\u0651\u0639 \u0627\u0644\u062D\u0645\u0644 (\u062A\u0639\u0627\u062F\u0644 Anki)", "True retention & workload forecast (Anki parity)")),
        h(
          "div",
          { class: "row wrap" },
          stat(pct(ret.young.rate) + " (" + ret.young.total + ")", L("\u0627\u062D\u062A\u0641\u0627\u0638 \u0634\u0627\u0628 <\u0662\u0661 \u064A\u0648\u0645", "Young retention <21d")),
          stat(pct(ret.mature.rate) + " (" + ret.mature.total + ")", L("\u0627\u062D\u062A\u0641\u0627\u0638 \u0646\u0627\u0636\u062C \u2265\u0662\u0661 \u064A\u0648\u0645", "Mature retention \u226521d")),
          stat(fut.total, L("\u0645\u0633\u062A\u062D\u0642 \u062E\u0644\u0627\u0644 \u0663\u0660 \u064A\u0648\u0645", "Due in next 30 days")),
          stat(fut.overdue, L("\u0645\u062A\u0623\u062E\u0631 \u0627\u0644\u0622\u0646", "Overdue now")),
          stat("~" + sim.steadyStatePerDay, L("\u0645\u0631\u0627\u062C\u0639\u0629/\u064A\u0648\u0645 \u0645\u0633\u062A\u0642\u0628\u0644\u064B\u0627 (\u062A\u0642\u062F\u064A\u0631)", "Reviews/day steady state (estimate)"))
        ),
        h("p", { class: "small muted mt-s" }, advice + " " + L("\u0623\u0632\u0631\u0627\u0631 \u0663\u0660 \u064A\u0648\u0645: \u0645\u062C\u062F\u062F\u064B\u0627 " + ret.buttons.again + " \xB7 \u0635\u0639\u0628 " + ret.buttons.hard + " \xB7 \u062C\u064A\u062F " + ret.buttons.good + " \xB7 \u0633\u0647\u0644 " + ret.buttons.easy + ".", "Buttons 30d: again " + ret.buttons.again + " \xB7 hard " + ret.buttons.hard + " \xB7 good " + ret.buttons.good + " \xB7 easy " + ret.buttons.easy + "."))
      );
    }
    async function burySiblings(allCards, answered) {
      var A = globalThis.ApexAnkiParity;
      if (!A || !answered || !answered.noteId) return [];
      if (typeof localStorage !== "undefined" && localStorage.getItem("apex_bury_siblings") === "0") return [];
      var ids = A.siblingsToBury(allCards || [], answered, {});
      if (!ids.length) return [];
      var until = window.ApexQuality && window.ApexQuality.buryUntilTomorrow ? window.ApexQuality.buryUntilTomorrow(Date.now()) : Date.now() + 864e5;
      var buried = [];
      for (var i = 0; i < ids.length; i++) {
        var c = await db().get("cards", ids[i]);
        if (!c || c.suspended) continue;
        if (c.buriedUntil && c.buriedUntil > Date.now()) continue;
        buried.push({ id: c.id, prevBuriedUntil: c.buriedUntil || null });
        await db().put("cards", Object.assign({}, c, { buriedUntil: until, updated: Date.now() }));
      }
      return buried;
    }
    async function unbury(buried) {
      for (var i = 0; i < (buried || []).length; i++) {
        var c = await db().get("cards", buried[i].id);
        if (!c) continue;
        var next = Object.assign({}, c, { updated: Date.now() });
        if (buried[i].prevBuriedUntil) next.buriedUntil = buried[i].prevBuriedUntil;
        else delete next.buriedUntil;
        await db().put("cards", next);
      }
    }
    function readMindDb(name) {
      return new Promise(function(resolve) {
        if (!inBrowser || !window.indexedDB) return resolve([]);
        var done = function(v) {
          resolve(v || []);
        };
        var open = function() {
          var req;
          try {
            req = indexedDB.open(name);
          } catch (e) {
            return done([]);
          }
          req.onsuccess = function() {
            var d = req.result;
            if (!d.objectStoreNames.contains("maps")) {
              d.close();
              return done([]);
            }
            var rq = d.transaction("maps", "readonly").objectStore("maps").getAll();
            rq.onsuccess = function() {
              var v = rq.result;
              d.close();
              done(v);
            };
            rq.onerror = function() {
              d.close();
              done([]);
            };
          };
          req.onerror = function() {
            done([]);
          };
          req.onblocked = function() {
            done([]);
          };
        };
        if (indexedDB.databases) {
          indexedDB.databases().then(function(list) {
            if ((list || []).some(function(x) {
              return x.name === name;
            })) open();
            else done([]);
          }).catch(function() {
            done([]);
          });
        } else open();
      });
    }
    async function loadMindMaps() {
      var both = await Promise.all([readMindDb("apex-mind-studio"), readMindDb("apex-mindmaps")]);
      return both[0].concat(both[1]);
    }
    async function mountNoteLinks(host, noteId, go) {
      if (!inBrowser || !host) return;
      var NL = globalThis.ApexNotesLinks;
      if (!NL) return;
      injectCss();
      var notes = await db().getAll("notes");
      var me = notes.filter(function(n) {
        return n.id === noteId;
      })[0];
      if (!me) return;
      var res = NL.resolveNoteLinks(notes);
      var titleOf = function(key) {
        var id = key.replace(/^note:/, "");
        var n = notes.filter(function(x) {
          return x.id === id;
        })[0];
        return n ? n.title || L("\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646", "Untitled") : key;
      };
      var out = res.edges.filter(function(e) {
        return e.from === "note:" + noteId && e.to.indexOf("note:") === 0;
      });
      var back = (NL.backlinks(res.edges).get("note:" + noteId) || []).filter(function(e) {
        return e.from.indexOf("note:") === 0;
      });
      var unres = res.unresolved.filter(function(u) {
        return u.from === noteId;
      });
      var amb = res.ambiguous.filter(function(u) {
        return u.from === noteId;
      });
      var btn = function(label, fn) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn small secondary";
        b.textContent = label;
        b.onclick = fn;
        return b;
      };
      host.textContent = "";
      var card = document.createElement("div");
      card.className = "card mt apex-note-links";
      var head = document.createElement("h3");
      head.textContent = L("\u0631\u0648\u0627\u0628\u0637 [[...]] \u0648\u0627\u0644\u0639\u0643\u0633\u064A\u0629", "[[...]] links & backlinks");
      card.append(head);
      var line = function(label, items, empty) {
        var p2 = document.createElement("p");
        p2.className = "small";
        var b = document.createElement("b");
        b.textContent = label + ": ";
        p2.append(b);
        if (!items.length) {
          var s = document.createElement("span");
          s.className = "muted";
          s.textContent = empty;
          p2.append(s);
        }
        items.forEach(function(it) {
          p2.append(it);
        });
        card.append(p2);
      };
      line(L("\u062A\u062E\u0631\u062C \u0625\u0644\u0649", "Links to"), out.map(function(e) {
        return btn(titleOf(e.to), function() {
          go("notes/" + e.to.replace(/^note:/, ""));
        });
      }), L("\u0644\u0627 \u0631\u0648\u0627\u0628\u0637 \u0628\u0639\u062F \u2014 \u0627\u0643\u062A\u0628 [[\u0639\u0646\u0648\u0627\u0646 \u0645\u0644\u0627\u062D\u0638\u0629]] \u062F\u0627\u062E\u0644 \u0627\u0644\u0646\u0635", "None yet \u2014 write [[note title]] in the body"));
      line(L("\u062A\u0623\u062A\u064A \u0645\u0646", "Backlinks"), back.map(function(e) {
        return btn(titleOf(e.from), function() {
          go("notes/" + e.from.replace(/^note:/, ""));
        });
      }), L("\u0644\u0627 \u0645\u0644\u0627\u062D\u0638\u0629 \u062A\u0631\u0628\u0637 \u0647\u0646\u0627 \u0628\u0639\u062F", "No note links here yet"));
      if (unres.length) line(L("\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629 (\u0627\u0636\u063A\u0637 \u0644\u0644\u0625\u0646\u0634\u0627\u0621)", "Missing (tap to create)"), unres.map(function(u) {
        return btn(u.target, async function() {
          var n = await db().create("notes", { title: u.target, body: "", subjectId: me.subjectId || null, documentId: null, tags: [], favorite: 0 }, "note");
          go("notes/" + n.id);
        });
      }), "");
      if (amb.length) {
        var p = document.createElement("p");
        p.className = "small muted";
        p.textContent = L("\u0631\u0648\u0627\u0628\u0637 \u063A\u0627\u0645\u0636\u0629 (\u0639\u0646\u0648\u0627\u0646 \u0645\u0643\u0631\u0631\u060C \u0644\u0645 \u062A\u064F\u062E\u0645\u064E\u0651\u0646): ", "Ambiguous links (duplicate title, never guessed): ") + amb.map(function(a) {
          return a.target;
        }).join("\u060C ");
        card.append(p);
      }
      try {
        var gTitle = document.createElement("p");
        gTitle.className = "small";
        var gb = document.createElement("b");
        gb.textContent = L("\u0631\u0633\u0645 \u0627\u0644\u0631\u0648\u0627\u0628\u0637", "Links graph") + ": ";
        gTitle.append(gb);
        card.append(gTitle);
        var depth = 2;
        var cv = document.createElement("canvas");
        cv.className = "apex-graph";
        cv.setAttribute("aria-label", L("\u0631\u0633\u0645 \u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0645\u0644\u0627\u062D\u0638\u0629", "Note links graph"));
        card.append(cv);
        var laid = null;
        var drawGraph = function() {
          var W = cv.clientWidth || 320, H = 240, dpr = Math.min(2, window.devicePixelRatio || 1);
          cv.width = W * dpr;
          cv.height = H * dpr;
          var g = cv.getContext("2d");
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.clearRect(0, 0, W, H);
          laid = NL.graphLayout(res.edges, "note:" + noteId, depth, W, H);
          var byKey = {};
          laid.nodes.forEach(function(n) {
            byKey[n.key] = n;
          });
          g.strokeStyle = "rgba(124,58,237,.45)";
          g.lineWidth = 1.4;
          laid.edges.forEach(function(e) {
            var a = byKey[e.from], b = byKey[e.to];
            if (!a || !b) return;
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(b.x, b.y);
            g.stroke();
          });
          g.font = "12px system-ui,sans-serif";
          g.textAlign = "center";
          laid.nodes.forEach(function(n) {
            g.beginPath();
            g.arc(n.x, n.y, n.r, 0, Math.PI * 2);
            g.fillStyle = n.key === "note:" + noteId ? "#7c3aed" : "#38bdf8";
            g.fill();
            g.fillStyle = getComputedStyle(document.body).color || "#111";
            var label = n.type === "note" ? titleOf(n.key) : n.key;
            if (label.length > 22) label = label.slice(0, 22) + "\u2026";
            g.fillText(label, Math.max(34, Math.min(W - 34, n.x)), Math.max(12, n.y - n.r - 4));
          });
          if (laid.nodes.length <= 1) {
            g.fillStyle = "#888";
            g.fillText(L("\u0644\u0627 \u0631\u0648\u0627\u0628\u0637 \u0628\u0639\u062F", "No links yet"), W / 2, H / 2 + 24);
          }
        };
        requestAnimationFrame(drawGraph);
        cv.addEventListener("click", function(ev) {
          if (!laid) return;
          var r = cv.getBoundingClientRect();
          var x = ev.clientX - r.left, y = ev.clientY - r.top, best = null, bd = 1e9;
          laid.nodes.forEach(function(n) {
            var d = Math.hypot(n.x - x, n.y - y);
            if (d < bd) {
              bd = d;
              best = n;
            }
          });
          if (best && bd <= Math.max(22, best.r + 12) && best.type === "note" && best.id !== noteId)
            go("notes/" + best.id);
        });
        var depthBtn = btn(L("\u062A\u0648\u0633\u064A\u0639/\u062A\u0642\u0644\u064A\u0635 \u0627\u0644\u0631\u0633\u0645", "Expand/shrink graph"), function() {
          depth = depth >= 3 ? 1 : depth + 1;
          drawGraph();
        });
        card.append(depthBtn);
      } catch (e) {
      }
      host.append(card);
    }
    function attachLinkAutocomplete(ed, noteId, onInsert) {
      if (!inBrowser || !ed || ed._apexAc) return function() {
      };
      var NL = globalThis.ApexNotesLinks;
      if (!NL) return function() {
      };
      injectCss();
      ed._apexAc = true;
      var box = null, items = [], sel = 0, cache = null, cacheAt = 0, ctx = null;
      function close() {
        if (box) {
          box.remove();
          box = null;
        }
        items = [];
        ctx = null;
      }
      async function notes() {
        if (cache && Date.now() - cacheAt < 8e3) return cache;
        cache = await db().getAll("notes");
        cacheAt = Date.now();
        return cache;
      }
      function caretCtx() {
        var s = window.getSelection();
        if (!s || !s.rangeCount || !s.isCollapsed) return null;
        var node = s.anchorNode;
        if (!node || node.nodeType !== 3 || !ed.contains(node)) return null;
        var before = node.textContent.slice(0, s.anchorOffset);
        var m = before.match(/\[\[([^\[\]|#\n]*)$/);
        if (!m) return null;
        return { node, start: s.anchorOffset - m[0].length, end: s.anchorOffset, q: m[1] };
      }
      function paint() {
        if (!box) {
          box = document.createElement("div");
          box.className = "apex-link-ac";
          box.setAttribute("role", "listbox");
          document.body.append(box);
        }
        var r = ed.getBoundingClientRect();
        box.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 240)) + "px";
        box.style.top = Math.min(window.innerHeight - 240, r.top + 56) + "px";
        box.textContent = "";
        items.forEach(function(it, i) {
          var b = document.createElement("button");
          b.type = "button";
          if (i === sel) b.className = "on";
          b.textContent = (it.pinned ? "\u{1F4CC} " : "") + it.title + (it.folder ? " \xB7 " + it.folder : "");
          b.onmousedown = function(e) {
            e.preventDefault();
            pick(i);
          };
          box.append(b);
        });
        if (!items.length) {
          var d = document.createElement("div");
          d.className = "small muted";
          d.style.padding = "10px";
          d.textContent = L("\u0644\u0627 \u0645\u0644\u0627\u062D\u0638\u0629 \u0645\u0637\u0627\u0628\u0642\u0629 \u2014 \u0623\u0643\u0645\u0644 \u0627\u0644\u0643\u062A\u0627\u0628\u0629 \u062B\u0645 ]] \u0648\u0633\u064A\u0638\u0647\u0631 \u0632\u0631 \u0625\u0646\u0634\u0627\u0626\u0647\u0627", "No match \u2014 finish with ]] and a create button appears");
          box.append(d);
        }
      }
      function pick(i) {
        var it = items[i];
        if (!it || !ctx) return close();
        var text = "[[" + it.title + "]]";
        var range = document.createRange();
        range.setStart(ctx.node, ctx.start);
        range.setEnd(ctx.node, ctx.end);
        range.deleteContents();
        var tn = document.createTextNode(text);
        range.insertNode(tn);
        var s = window.getSelection();
        var after = document.createRange();
        after.setStartAfter(tn);
        after.collapse(true);
        s.removeAllRanges();
        s.addRange(after);
        close();
        ed.focus();
        if (onInsert) onInsert();
        ed.dispatchEvent(new Event("input", { bubbles: true }));
      }
      async function onInput() {
        ctx = caretCtx();
        if (!ctx) return close();
        items = NL.suggestLinks(await notes(), ctx.q, noteId, 8);
        sel = 0;
        paint();
      }
      function onKey(e) {
        if (!box) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % Math.max(1, items.length);
          paint();
        } else if ((e.key === "Enter" || e.key === "Tab") && items.length) {
          e.preventDefault();
          pick(sel);
        } else if (e.key === "Escape") close();
      }
      ed.addEventListener("input", onInput);
      ed.addEventListener("keydown", onKey, true);
      ed.addEventListener("blur", function() {
        setTimeout(close, 180);
      });
      return function() {
        close();
        ed._apexAc = false;
        ed.removeEventListener("input", onInput);
        ed.removeEventListener("keydown", onKey, true);
      };
    }
    var BTN_KEY = "apex.occlusion.buttons.v1";
    var ACTIONS = [
      { id: "image", label: function() {
        return L("\u0635\u0648\u0631\u0629", "Image");
      } },
      { id: "mode", label: function() {
        return L("\u0627\u0644\u0648\u0636\u0639", "Mode");
      } },
      { id: "dup", label: function() {
        return L("\u0646\u0633\u062E \u0645\u0631\u0628\u0639", "Duplicate box");
      } },
      { id: "del", label: function() {
        return L("\u062D\u0630\u0641 \u0645\u0631\u0628\u0639", "Delete box");
      } },
      { id: "export", label: function() {
        return L("\u062A\u0635\u062F\u064A\u0631", "Export");
      } },
      { id: "import", label: function() {
        return L("\u0627\u0633\u062A\u064A\u0631\u0627\u062F", "Import");
      } },
      { id: "customize", label: function() {
        return L("\u062A\u062E\u0635\u064A\u0635 \u0627\u0644\u0623\u0632\u0631\u0627\u0631", "Customize buttons");
      } }
    ];
    function loadBtnCfg() {
      var def = { order: ACTIONS.map(function(a) {
        return a.id;
      }), hidden: ["export", "import", "customize"] };
      try {
        var raw = JSON.parse(localStorage.getItem(BTN_KEY) || "null");
        if (raw && Array.isArray(raw.order)) {
          var known = ACTIONS.map(function(a) {
            return a.id;
          });
          var order = raw.order.filter(function(id) {
            return known.indexOf(id) >= 0;
          });
          known.forEach(function(id) {
            if (order.indexOf(id) < 0) order.push(id);
          });
          return { order, hidden: (raw.hidden || []).filter(function(id) {
            return known.indexOf(id) >= 0;
          }) };
        }
      } catch (e) {
      }
      return def;
    }
    function saveBtnCfg(cfg) {
      try {
        localStorage.setItem(BTN_KEY, JSON.stringify(cfg));
      } catch (e) {
      }
    }
    async function openOcclusionStudio(opts) {
      opts = opts || {};
      if (!inBrowser) return;
      injectCss();
      if (document.querySelector(".apex-occ-studio")) return;
      var decks = await db().getAll("decks").catch(function() {
        return [];
      });
      var docs = await db().getAll("documents").catch(function() {
        return [];
      });
      var state = {
        image: "",
        imgW: 1e3,
        imgH: 750,
        rects: [],
        sel: null,
        mode: "hide-all",
        prompt: "",
        extra: "",
        tags: "",
        typeIn: 0,
        deckId: opts.deckId || decks[0] && decks[0].id || "",
        newDeckName: "",
        sourceDocId: "",
        sourcePage: "",
        sourceLabel: "",
        noteId: null,
        existing: []
      };
      if (opts.editCard && opts.editCard.noteId) {
        var all = await db().getAll("cards");
        state.existing = all.filter(function(c) {
          return c.noteId === opts.editCard.noteId && c.type === "occlusion";
        }).sort(function(a, b) {
          return (a.ord || 0) - (b.ord || 0);
        });
        var payload = ApexOcclusion.payloadFromCards(state.existing);
        if (payload) {
          state.image = payload.image;
          state.imgW = payload.imgW;
          state.imgH = payload.imgH;
          state.rects = payload.rects;
          state.mode = payload.mode;
          state.prompt = payload.prompt;
          state.extra = payload.extra;
          state.tags = (payload.tags || []).join(" ");
          state.typeIn = payload.typeIn;
          state.deckId = state.existing[0].deckId;
          state.noteId = opts.editCard.noteId;
          state.sourceDocId = payload.source && payload.source.docId || "";
          state.sourcePage = payload.source && payload.source.page || "";
          state.sourceLabel = payload.source && payload.source.label || "";
        }
      }
      var cfg = loadBtnCfg();
      var root = document.createElement("div");
      root.className = "apex-occ-studio";
      root.dir = "rtl";
      root.innerHTML = '<div class="apex-occ-bar" id="occBar"></div><div class="apex-occ-main"><div class="apex-occ-stage" id="occStage"></div><p class="small" id="occHint" style="max-width:980px;margin:8px auto;color:#c9c9d4"></p><div class="apex-occ-form" id="occForm"></div></div>';
      document.body.append(root);
      var bar = root.querySelector("#occBar"), stage = root.querySelector("#occStage"), form = root.querySelector("#occForm"), hint = root.querySelector("#occHint");
      var status = document.createElement("span");
      status.style.cssText = "flex:1;text-align:center;color:#c9c9d4";
      function setStatus(m) {
        status.textContent = m || "";
      }
      function close() {
        root.remove();
        if (opts.onDone) opts.onDone();
      }
      function currentPayload() {
        return {
          kind: "apex-occlusion",
          version: 1,
          prompt: state.prompt,
          extra: state.extra,
          tags: state.tags.split(/[\s,،]+/).filter(Boolean),
          mode: state.mode,
          image: state.image,
          imgW: state.imgW,
          imgH: state.imgH,
          rects: state.rects,
          typeIn: state.typeIn,
          source: {
            docId: state.sourceDocId || null,
            page: state.sourcePage ? parseInt(state.sourcePage, 10) : null,
            label: state.sourceLabel
          }
        };
      }
      function syncForm() {
        state.prompt = form.querySelector("#occPrompt").value;
        state.extra = form.querySelector("#occExtra").value;
        state.tags = form.querySelector("#occTags").value;
        state.typeIn = form.querySelector("#occTypeIn").checked ? 1 : 0;
        state.deckId = form.querySelector("#occDeck").value;
        state.newDeckName = form.querySelector("#occNewDeck").value.trim();
        state.sourceDocId = form.querySelector("#occSrcDoc").value;
        state.sourcePage = form.querySelector("#occSrcPage").value;
        state.sourceLabel = form.querySelector("#occSrcLabel").value;
        var lab = form.querySelector("#occLabel");
        if (lab && state.sel) {
          var r = state.rects.filter(function(x) {
            return x.id === state.sel;
          })[0];
          if (r) r.label = lab.value;
        }
      }
      function renderBar() {
        bar.textContent = "";
        var title = document.createElement("b");
        title.textContent = L("\u0625\u062E\u0641\u0627\u0621 \u0635\u0648\u0631\u0629", "Image Occlusion");
        bar.append(title);
        var visible = cfg.order.filter(function(id) {
          return cfg.hidden.indexOf(id) < 0;
        }).slice(0, 5);
        visible.forEach(function(id) {
          var a = ACTIONS.filter(function(x2) {
            return x2.id === id;
          })[0];
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = id === "mode" ? L(state.mode === "hide-all" ? "\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0643\u0644" : "\u0625\u062E\u0641\u0627\u0621 \u0648\u0627\u062D\u062F", state.mode) : a.label();
          if (id === "mode") b.className = "on";
          b.onclick = function() {
            runAction(id);
          };
          bar.append(b);
        });
        var more = document.createElement("button");
        more.type = "button";
        more.textContent = L("\u0627\u0644\u0645\u0632\u064A\u062F", "More");
        more.onclick = openMore;
        bar.append(more);
        bar.append(status);
        var save = document.createElement("button");
        save.type = "button";
        save.className = "primary";
        save.textContent = L("\u062D\u0641\u0638 \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A", "Save cards");
        save.onclick = saveCards;
        bar.append(save);
        var x = document.createElement("button");
        x.type = "button";
        x.textContent = "\u2715";
        x.setAttribute("aria-label", L("\u0625\u063A\u0644\u0627\u0642", "Close"));
        x.onclick = close;
        bar.append(x);
      }
      function openMore() {
        var rest = cfg.order.filter(function(id) {
          return cfg.hidden.indexOf(id) >= 0 || cfg.order.filter(function(y) {
            return cfg.hidden.indexOf(y) < 0;
          }).indexOf(id) >= 5;
        });
        var sheet = document.createElement("div");
        sheet.style.cssText = "position:fixed;inset:auto 10px 10px 10px;z-index:100002;background:#1c1c22;border:1px solid #333;border-radius:14px;padding:12px;display:grid;gap:8px";
        rest.forEach(function(id) {
          var a = ACTIONS.filter(function(y) {
            return y.id === id;
          })[0];
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = a.label();
          b.style.cssText = "min-height:44px;border-radius:10px;border:1px solid #333;background:#23232a;color:#f2f2f2";
          b.onclick = function() {
            sheet.remove();
            runAction(id);
          };
          sheet.append(b);
        });
        var c = document.createElement("button");
        c.type = "button";
        c.textContent = L("\u0625\u063A\u0644\u0627\u0642", "Close");
        c.style.cssText = "min-height:44px;border-radius:10px;border:1px solid #333;background:#23232a;color:#f2f2f2";
        c.onclick = function() {
          sheet.remove();
        };
        sheet.append(c);
        root.append(sheet);
      }
      function openCustomize() {
        var sheet = document.createElement("div");
        sheet.style.cssText = "position:fixed;inset:10px;z-index:100002;background:#1c1c22;border:1px solid #333;border-radius:14px;padding:12px;overflow:auto;display:grid;gap:8px;align-content:start";
        var head = document.createElement("b");
        head.textContent = L("\u062A\u062E\u0635\u064A\u0635 \u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648 (\u0665 + \u0627\u0644\u0645\u0632\u064A\u062F\u060C \u062A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u0627\u0644\u062C\u0647\u0627\u0632)", "Customize studio buttons (5 + More, saved on device)");
        sheet.append(head);
        cfg.order.forEach(function(id, i) {
          var a = ACTIONS.filter(function(y) {
            return y.id === id;
          })[0];
          var row = document.createElement("div");
          row.style.cssText = "display:flex;gap:6px;align-items:center";
          var name = document.createElement("span");
          name.style.flex = "1";
          name.textContent = a.label();
          row.append(name);
          var mk = function(label, fn, dis) {
            var b = document.createElement("button");
            b.type = "button";
            b.textContent = label;
            b.disabled = !!dis;
            b.style.cssText = "min-height:40px;min-width:44px;border-radius:10px;border:1px solid #333;background:#23232a;color:#f2f2f2";
            b.onclick = fn;
            return b;
          };
          row.append(mk("\u2191", function() {
            var t = cfg.order[i - 1];
            cfg.order[i - 1] = id;
            cfg.order[i] = t;
            saveBtnCfg(cfg);
            sheet.remove();
            openCustomize();
            renderBar();
          }, i === 0));
          row.append(mk("\u2193", function() {
            var t = cfg.order[i + 1];
            cfg.order[i + 1] = id;
            cfg.order[i] = t;
            saveBtnCfg(cfg);
            sheet.remove();
            openCustomize();
            renderBar();
          }, i === cfg.order.length - 1));
          row.append(mk(cfg.hidden.indexOf(id) >= 0 ? "\u{1F648}" : "\u{1F441}", function() {
            cfg.hidden = cfg.hidden.indexOf(id) >= 0 ? cfg.hidden.filter(function(y) {
              return y !== id;
            }) : cfg.hidden.concat(id);
            saveBtnCfg(cfg);
            sheet.remove();
            openCustomize();
            renderBar();
          }));
          sheet.append(row);
        });
        var reset = document.createElement("button");
        reset.type = "button";
        reset.textContent = L("\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A", "Reset defaults");
        reset.style.cssText = "min-height:44px;border-radius:10px;border:1px solid #333;background:#23232a;color:#f2f2f2";
        reset.onclick = function() {
          cfg = { order: ACTIONS.map(function(a) {
            return a.id;
          }), hidden: ["export", "import", "customize"] };
          saveBtnCfg(cfg);
          sheet.remove();
          renderBar();
        };
        sheet.append(reset);
        var c = document.createElement("button");
        c.type = "button";
        c.textContent = L("\u062A\u0645", "Done");
        c.style.cssText = reset.style.cssText;
        c.onclick = function() {
          sheet.remove();
        };
        sheet.append(c);
        root.append(sheet);
      }
      function runAction(id) {
        syncForm();
        if (id === "image") pickImage();
        else if (id === "mode") {
          state.mode = state.mode === "hide-all" ? "hide-one" : "hide-all";
          renderBar();
          renderStage();
        } else if (id === "dup") duplicateRect();
        else if (id === "del") deleteRect();
        else if (id === "export") exportJson();
        else if (id === "import") importJson();
        else if (id === "customize") openCustomize();
      }
      function pickImage() {
        var input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = async function() {
          var file = input.files && input.files[0];
          if (!file) return;
          try {
            var out = await compressImage(file);
            state.image = out.uri;
            state.imgW = out.w;
            state.imgH = out.h;
            if (!state.rects.length) state.rects = [];
            renderStage();
            setStatus(L("\u0635\u0648\u0631\u0629 \u062C\u0627\u0647\u0632\u0629 \u2014 \u0627\u0633\u062D\u0628 \u0639\u0644\u0649 \u0627\u0644\u0635\u0648\u0631\u0629 \u0644\u0631\u0633\u0645 \u0645\u0631\u0628\u0639 \u0625\u062E\u0641\u0627\u0621", "Image ready \u2014 drag on it to draw a mask"));
          } catch (e) {
            setStatus(L("\u062A\u0639\u0630\u0651\u0631\u062A \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629: ", "Could not read image: ") + e.message);
          }
        };
        input.click();
      }
      function compressImage(file) {
        return new Promise(function(resolve, reject) {
          var url = URL.createObjectURL(file);
          var img = new Image();
          img.onload = function() {
            var w = img.naturalWidth, h = img.naturalHeight;
            var finish = function(uri, ow, oh) {
              URL.revokeObjectURL(url);
              resolve({ uri, w: ow, h: oh });
            };
            if (file.type === "image/png" && file.size <= 900 * 1024 && Math.max(w, h) <= 2e3) {
              var rd = new FileReader();
              rd.onload = function() {
                finish(String(rd.result), w, h);
              };
              rd.onerror = function() {
                reject(new Error("read failed"));
              };
              rd.readAsDataURL(file);
              return;
            }
            var scale = Math.min(1, 1600 / Math.max(w, h));
            var c = document.createElement("canvas");
            c.width = Math.round(w * scale);
            c.height = Math.round(h * scale);
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            finish(c.toDataURL("image/jpeg", 0.85), c.width, c.height);
          };
          img.onerror = function() {
            URL.revokeObjectURL(url);
            reject(new Error("bad image"));
          };
          img.src = url;
        });
      }
      function duplicateRect() {
        var r = state.rects.filter(function(x) {
          return x.id === state.sel;
        })[0];
        if (!r) return setStatus(L("\u062D\u062F\u0651\u062F \u0645\u0631\u0628\u0639\u064B\u0627 \u0623\u0648\u0644\u064B\u0627", "Select a box first"));
        var copy = { id: "r" + Date.now().toString(36), x: Math.min(0.95, r.x + 0.03), y: Math.min(0.95, r.y + 0.03), w: r.w, h: r.h, label: r.label };
        state.rects.push(copy);
        state.sel = copy.id;
        renderStage();
        renderForm();
      }
      function deleteRect() {
        if (!state.sel) return setStatus(L("\u062D\u062F\u0651\u062F \u0645\u0631\u0628\u0639\u064B\u0627 \u0623\u0648\u0644\u064B\u0627", "Select a box first"));
        state.rects = state.rects.filter(function(x) {
          return x.id !== state.sel;
        });
        state.sel = null;
        renderStage();
        renderForm();
      }
      function exportJson() {
        var v = ApexOcclusion.validatePayload(currentPayload());
        if (!v.ok) return setStatus(L("\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0644\u062A\u0635\u062F\u064A\u0631: ", "Cannot export: ") + v.errors.join("\u061B "));
        download("apex-occlusion.json", new Blob([JSON.stringify(v.payload, null, 1)], { type: "application/json" }));
        setStatus(L("\u0646\u064F\u0632\u0651\u0644 JSON \u0627\u0644\u0625\u062E\u0641\u0627\u0621", "Occlusion JSON downloaded"));
      }
      function importJson() {
        var input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,application/json";
        input.onchange = async function() {
          var file = input.files && input.files[0];
          if (!file) return;
          try {
            var raw = JSON.parse(await file.text());
            var v = ApexOcclusion.validatePayload(raw);
            if (!v.ok) throw new Error(v.errors.join("\u061B "));
            var p = v.payload;
            state.image = p.image;
            state.imgW = p.imgW;
            state.imgH = p.imgH;
            state.rects = p.rects;
            state.mode = p.mode;
            state.prompt = p.prompt;
            state.extra = p.extra;
            state.tags = (p.tags || []).join(" ");
            state.typeIn = p.typeIn;
            state.sourceDocId = p.source && p.source.docId || "";
            state.sourcePage = p.source && p.source.page || "";
            state.sourceLabel = p.source && p.source.label || "";
            state.sel = null;
            renderBar();
            renderStage();
            renderForm();
            setStatus(L("\u0627\u0633\u062A\u064F\u0648\u0631\u062F \u2014 \u0631\u0627\u062C\u0639 \u062B\u0645 \u0627\u062D\u0641\u0638", "Imported \u2014 review then save"));
          } catch (e) {
            setStatus(L("\u0627\u0633\u062A\u064A\u0631\u0627\u062F \u0641\u0634\u0644: ", "Import failed: ") + e.message);
          }
        };
        input.click();
      }
      async function saveCards() {
        syncForm();
        var v = ApexOcclusion.validatePayload(currentPayload());
        if (!v.ok) return setStatus(L("\u0646\u0627\u0642\u0635: ", "Missing: ") + v.errors.join("\u061B "));
        if (state.typeIn && state.rects.some(function(r) {
          return !r.label.trim();
        }))
          return setStatus(L("\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u062A\u062D\u062A\u0627\u062C \u0627\u0633\u0645\u064B\u0627 \u0644\u0643\u0644 \u0645\u0631\u0628\u0639", "Type-in needs a label on every box"));
        try {
          var deckId = state.deckId;
          if (state.newDeckName) {
            var nd = await db().create("decks", { name: state.newDeckName, parentId: null }, "deck");
            deckId = nd.id;
          }
          if (!deckId) {
            var created = await db().create("decks", { name: L("\u0625\u062E\u0641\u0627\u0621 \u0635\u0648\u0631\u0629 \u2014 \u062A\u0634\u0631\u064A\u062D", "Image Occlusion \u2014 Anatomy"), parentId: null }, "deck");
            deckId = created.id;
          }
          var now = Date.now();
          var noteId = state.noteId || db().uid("note");
          var cards = ApexOcclusion.expandPayload(v.payload, {
            deckId,
            noteId,
            now,
            idFor: function(i) {
              return db().uid("card");
            }
          });
          if (state.existing.length) {
            var entries = [];
            var usedOld = {};
            cards.forEach(function(c) {
              var old = state.existing.filter(function(o) {
                return !usedOld[o.id] && o.fields && o.fields.occlusion && o.fields.occlusion.target === c.fields.occlusion.target;
              })[0];
              if (old) {
                usedOld[old.id] = 1;
                entries.push({ store: "cards", record: Object.assign({}, old, { deckId, ord: c.ord, fields: c.fields, tags: c.tags, updated: now }) });
              } else entries.push({ store: "cards", record: c });
            });
            state.existing.filter(function(o) {
              return !usedOld[o.id];
            }).forEach(function(old) {
              entries.push({ store: "cards", record: Object.assign({}, old, { suspended: 1, updated: now }) });
            });
            await db().writeManyAtomic(entries);
          } else {
            await db().putMany("cards", cards);
          }
          toast(L("\u062D\u064F\u0641\u0638\u062A " + cards.length + " \u0628\u0637\u0627\u0642\u0629 \u0625\u062E\u0641\u0627\u0621 \u2014 \u062C\u062F\u0648\u0644\u0629 FSRS \u0643\u0627\u0644\u0645\u0639\u062A\u0627\u062F", "Saved " + cards.length + " occlusion cards \u2014 FSRS scheduling as usual"), "ok");
          close();
        } catch (e) {
          setStatus(L("\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638: ", "Save failed: ") + e.message);
        }
      }
      function renderStage() {
        stage.textContent = "";
        hint.textContent = state.image ? L(
          "\u0627\u0633\u062D\u0628 \u0639\u0644\u0649 \u0627\u0644\u0635\u0648\u0631\u0629 \u0644\u0631\u0633\u0645 \u0645\u0631\u0628\u0639. \u0627\u0633\u062D\u0628 \u0627\u0644\u0645\u0631\u0628\u0639 \u0644\u062A\u062D\u0631\u064A\u0643\u0647\u060C \u0648\u0627\u0644\u062F\u0627\u0626\u0631\u0629 \u0641\u064A \u0632\u0627\u0648\u064A\u062A\u0647 \u0644\u062A\u063A\u064A\u064A\u0631 \u062D\u062C\u0645\u0647. \u0628\u0637\u0627\u0642\u0629 \u0644\u0643\u0644 \u0645\u0631\u0628\u0639: \u064A\u064F\u0643\u0634\u0641 \u0647\u0648 \u0648\u064A\u064F\u062E\u0641\u0649 \u0627\u0644\u0628\u0627\u0642\u064A (" + (state.mode === "hide-all" ? "\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0643\u0644" : "\u0625\u062E\u0641\u0627\u0621 \u0648\u0627\u062D\u062F") + ").",
          "Drag on the image to draw a box. Drag a box to move it, its corner dot to resize. One card per box."
        ) : L("\u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629 \u062A\u0634\u0631\u064A\u062D \u0623\u0648\u0644\u064B\u0627 (\u0632\u0631 \xAB\u0635\u0648\u0631\u0629\xBB). \u062A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A \u0628\u0639\u062F \u0627\u0644\u062D\u0641\u0638.", "Pick an anatomy image first. Works offline after saving.");
        if (!state.image) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = L("\u0627\u062E\u062A\u0631 \u0635\u0648\u0631\u0629", "Choose image");
          b.style.cssText = "display:block;margin:30px auto;min-height:52px;padding:10px 22px;border-radius:12px;border:1px solid #333;background:#7c3aed;color:#fff;font-size:1.05rem";
          b.onclick = pickImage;
          stage.append(b);
          return;
        }
        var img = document.createElement("img");
        img.src = state.image;
        img.alt = "";
        stage.append(img);
        state.rects.forEach(function(r) {
          var el = document.createElement("div");
          el.className = "apex-occ-rect" + (r.id === state.sel ? " sel" : "");
          el.dataset.id = r.id;
          el.style.left = r.x * 100 + "%";
          el.style.top = r.y * 100 + "%";
          el.style.width = r.w * 100 + "%";
          el.style.height = r.h * 100 + "%";
          var tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = r.label || L("\u0628\u0644\u0627 \u0627\u0633\u0645", "unlabeled");
          el.append(tag);
          var handle = document.createElement("span");
          handle.className = "handle";
          handle.dataset.handle = "1";
          el.append(handle);
          stage.append(el);
        });
      }
      function renderForm() {
        var selRect = state.rects.filter(function(x) {
          return x.id === state.sel;
        })[0];
        var deckOpts = decks.map(function(d) {
          return '<option value="' + esc(d.id) + '"' + (d.id === state.deckId ? " selected" : "") + ">" + esc(d.name) + "</option>";
        }).join("");
        var docOpts = '<option value="">' + L("\u2014 \u0628\u0644\u0627 \u0645\u0635\u062F\u0631 \u2014", "\u2014 no source \u2014") + "</option>" + docs.filter(function(d) {
          return d.kind !== "note";
        }).slice(0, 300).map(function(d) {
          return '<option value="' + esc(d.id) + '"' + (d.id === state.sourceDocId ? " selected" : "") + ">" + esc(d.name) + "</option>";
        }).join("");
        form.innerHTML = (selRect ? "<label>" + L("\u0627\u0633\u0645 \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0645\u062D\u062F\u062F (\u064A\u0638\u0647\u0631 \u0628\u0639\u062F \u0627\u0644\u0643\u0634\u0641)", "Selected part label (shown after reveal)") + '<input id="occLabel" dir="auto" value="' + esc(selRect.label) + '" placeholder="Femoral artery"></label>' : "") + "<label>" + L("\u0633\u0624\u0627\u0644/\u062A\u0648\u062C\u064A\u0647 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)", "Prompt (optional)") + '<input id="occPrompt" dir="auto" value="' + esc(state.prompt) + '" placeholder="' + L("\u0645\u0627 \u0647\u0630\u0627 \u0627\u0644\u062C\u0632\u0621\u061F", "Name this structure") + '"></label><div class="apex-occ-grid2"><label>' + L("\u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629", "Deck") + '<select id="occDeck">' + deckOpts + "</select></label><label>" + L("\u0623\u0648 \u0645\u062C\u0645\u0648\u0639\u0629 \u062C\u062F\u064A\u062F\u0629", "Or new deck") + '<input id="occNewDeck" dir="auto" value="' + esc(state.newDeckName) + '"></label></div><div class="apex-occ-grid2"><label>' + L("\u0648\u0633\u0648\u0645", "Tags") + '<input id="occTags" dir="auto" value="' + esc(state.tags) + '" placeholder="anatomy lower-limb"></label><label style="align-content:end"><span><input type="checkbox" id="occTypeIn" style="width:auto;min-height:auto"' + (state.typeIn ? " checked" : "") + "> " + L("\u0643\u062A\u0627\u0628\u0629 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u0642\u0628\u0644 \u0627\u0644\u0643\u0634\u0641", "Type the answer before reveal") + '</span></label></div><div class="apex-occ-grid2"><label>' + L("\u0627\u0644\u0645\u0635\u062F\u0631: \u0645\u0633\u062A\u0646\u062F", "Source document") + '<select id="occSrcDoc">' + docOpts + "</select></label><label>" + L("\u0635\u0641\u062D\u0629/\u0634\u0631\u064A\u062D\u0629", "Page/slide") + '<input id="occSrcPage" type="number" min="1" value="' + esc(state.sourcePage) + '"></label></div><label>' + L("\u0648\u0635\u0641 \u0627\u0644\u0645\u0635\u062F\u0631/\u0627\u0644\u0628\u0646\u064A\u0629", "Source/structure label") + '<input id="occSrcLabel" dir="auto" value="' + esc(state.sourceLabel) + '" placeholder="Sameh Doss \u2014 femoral triangle"></label><label>' + L("\u0634\u0631\u062D \u0625\u0636\u0627\u0641\u064A \u0628\u0639\u062F \u0627\u0644\u0643\u0634\u0641", "Extra explanation after reveal") + '<textarea id="occExtra" rows="2" dir="auto">' + esc(state.extra) + '</textarea></label><p class="small" style="color:#c9c9d4">' + state.rects.length + " " + L("\u0645\u0631\u0628\u0639 = ", "boxes = ") + state.rects.length + " " + L("\u0628\u0637\u0627\u0642\u0629 FSRS", "FSRS cards") + "</p>";
        var lab = form.querySelector("#occLabel");
        if (lab) lab.addEventListener("input", function() {
          syncForm();
          renderStage();
        });
      }
      var drag = null;
      function stagePos(e) {
        var r = stage.getBoundingClientRect();
        return {
          x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
          y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
        };
      }
      stage.addEventListener("pointerdown", function(e) {
        if (!state.image) return;
        syncForm();
        var pos = stagePos(e);
        var rectEl = e.target.closest ? e.target.closest(".apex-occ-rect") : null;
        stage.setPointerCapture(e.pointerId);
        if (rectEl) {
          var r = state.rects.filter(function(x) {
            return x.id === rectEl.dataset.id;
          })[0];
          state.sel = r.id;
          drag = {
            kind: e.target.dataset && e.target.dataset.handle ? "resize" : "move",
            id: r.id,
            sx: pos.x,
            sy: pos.y,
            orig: Object.assign({}, r)
          };
        } else {
          var nr = { id: "r" + Date.now().toString(36), x: pos.x, y: pos.y, w: 5e-3, h: 5e-3, label: "" };
          state.rects.push(nr);
          state.sel = nr.id;
          drag = { kind: "draw", id: nr.id, sx: pos.x, sy: pos.y, orig: Object.assign({}, nr) };
        }
        renderStage();
        renderForm();
        e.preventDefault();
      });
      stage.addEventListener("pointermove", function(e) {
        if (!drag) return;
        var pos = stagePos(e);
        var r = state.rects.filter(function(x) {
          return x.id === drag.id;
        })[0];
        if (!r) return;
        if (drag.kind === "move") {
          r.x = Math.min(1 - r.w, Math.max(0, drag.orig.x + pos.x - drag.sx));
          r.y = Math.min(1 - r.h, Math.max(0, drag.orig.y + pos.y - drag.sy));
        } else if (drag.kind === "resize") {
          r.w = Math.min(1 - r.x, Math.max(0.01, drag.orig.w + pos.x - drag.sx));
          r.h = Math.min(1 - r.y, Math.max(0.01, drag.orig.h + pos.y - drag.sy));
        } else {
          r.x = Math.min(drag.sx, pos.x);
          r.y = Math.min(drag.sy, pos.y);
          r.w = Math.max(5e-3, Math.abs(pos.x - drag.sx));
          r.h = Math.max(5e-3, Math.abs(pos.y - drag.sy));
        }
        renderStage();
      });
      function endDrag() {
        if (!drag) return;
        var r = state.rects.filter(function(x) {
          return x.id === drag.id;
        })[0];
        if (drag.kind === "draw" && r && (r.w < 0.02 || r.h < 0.02)) {
          r.w = Math.min(0.22, 1 - r.x);
          r.h = Math.min(0.09, 1 - r.y);
        }
        drag = null;
        renderStage();
        renderForm();
        var lab = form.querySelector("#occLabel");
        if (lab) lab.focus();
      }
      stage.addEventListener("pointerup", endDrag);
      stage.addEventListener("pointercancel", endDrag);
      renderBar();
      renderStage();
      renderForm();
      if (state.existing.length) setStatus(L("\u062A\u062D\u0631\u064A\u0631 " + state.existing.length + " \u0628\u0637\u0627\u0642\u0629 \u2014 \u0627\u0644\u062C\u062F\u0648\u0644\u0629 \u0645\u062D\u0641\u0648\u0638\u0629", "Editing " + state.existing.length + " cards \u2014 scheduling kept"));
    }
    return {
      statsCard,
      burySiblings,
      unbury,
      loadMindMaps,
      mountNoteLinks,
      attachLinkAutocomplete,
      openOcclusionStudio,
      loadBtnCfg
    };
  })();
  if (typeof globalThis !== "undefined") globalThis.ApexParity = ApexParity;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      ApexNotesLinks: globalThis.ApexNotesLinks,
      ApexPenLogic: globalThis.ApexPenLogic,
      ApexAnkiParity: globalThis.ApexAnkiParity,
      ApexOcclusion,
      ApexParity
    };
  }
})();
