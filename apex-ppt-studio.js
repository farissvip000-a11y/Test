(function() {
  "use strict";
  if (window.ApexPptStudio) return;
  var ar = function() {
    return (document.documentElement.lang || "ar") !== "en";
  };
  var L = function(a, e) {
    return ar() ? a : e;
  };
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k.indexOf("on") === 0) el.addEventListener(k.slice(2), v);
      else if (k === "checked" || k === "disabled" || k === "hidden" || k === "open") el[k] = !!v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function(x) {
        if (x != null && x !== false) el.append(x.nodeType ? x : document.createTextNode(String(x)));
      });
      else el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  var clone = function(x) {
    try {
      return structuredClone(x);
    } catch (e) {
      return JSON.parse(JSON.stringify(x));
    }
  };
  if (!document.getElementById("aps-css")) {
    var st = document.createElement("style");
    st.id = "aps-css";
    st.textContent = [
      ".aps-ed{display:flex;flex-direction:column;gap:8px}",
      ".aps-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
      ".aps-bar button{min-height:38px;padding:5px 10px;border-radius:10px;border:1px solid var(--border,#cbd5e1);background:var(--surface2,#f1f5f9);color:inherit;cursor:pointer;font-size:.85rem}",
      ".aps-bar button:disabled{opacity:.4}",
      ".aps-strip{display:flex;gap:6px;overflow-x:auto;padding:4px 2px;scrollbar-width:thin}",
      ".aps-chip{flex:0 0 auto;max-width:150px;padding:6px 8px;border-radius:10px;border:2px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:inherit;cursor:pointer;text-align:start;font-size:.75rem;line-height:1.35}",
      ".aps-chip.on{border-color:var(--accent,#2563eb)}",
      ".aps-chip b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".aps-prev{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:linear-gradient(135deg,#1e1b4b,#312e81 55%,#0f766e);color:#fff;padding:14px 16px;box-sizing:border-box}",
      ".aps-prev .t{font-weight:800;line-height:1.3;margin-bottom:8px;overflow-wrap:break-word}",
      ".aps-prev .b{line-height:1.55;white-space:pre-wrap;overflow-wrap:break-word}",
      ".aps-prev .ov{position:absolute;inset-inline-end:8px;bottom:8px;background:#b45309;color:#fff;border-radius:8px;padding:3px 8px;font-size:.72rem}",
      ".aps-ed input[type=text],.aps-ed textarea,.aps-ed select{width:100%;box-sizing:border-box;border:1px solid var(--border,#cbd5e1);border-radius:10px;padding:9px;background:var(--surface,#fff);color:inherit;font:inherit}",
      ".aps-ed label.small{display:block;margin:6px 0 3px;font-size:.8rem;opacity:.85}",
      ".aps-typo{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
      ".aps-typo .row{display:flex;align-items:center;gap:6px}",
      ".aps-typo input[type=range]{flex:1;min-width:0}",
      ".aps-warn{color:#b45309;font-size:.82rem;min-height:1em}",
      ".aps-modal{position:fixed;inset:0;z-index:100000;background:rgba(2,6,23,.55);display:flex;align-items:flex-end;justify-content:center}",
      ".aps-sheet{background:var(--surface,#fff);color:var(--text,#111);width:min(560px,100%);max-height:88dvh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;box-sizing:border-box}",
      ".aps-brow{display:flex;align-items:center;gap:6px;padding:7px 4px;border-bottom:1px solid var(--border,#e5e7eb)}",
      ".aps-brow .grow{flex:1;min-width:0}",
      ".aps-brow button{min-width:40px;min-height:40px;border-radius:10px;border:1px solid var(--border,#cbd5e1);background:var(--surface2,#f1f5f9);color:inherit;cursor:pointer}",
      ".aps-brow button[aria-pressed=true]{background:var(--accent,#2563eb);color:#fff}",
      ".aps-check{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:8px;cursor:pointer;text-align:start}",
      ".aps-check>input[type=checkbox]{flex:0 0 auto;width:24px;height:24px;margin:2px 0 0;padding:0}",
      ".aps-check>span{flex:1 1 auto;min-width:0;line-height:1.5;overflow-wrap:break-word}",
      ".aps-brow button:disabled{opacity:.35}",
      "@media(max-width:480px){.aps-typo{grid-template-columns:1fr}}"
    ].join("\n");
    document.head.append(st);
  }
  function bodyOf(s) {
    if (!s) return "";
    switch (s.layout) {
      case "title":
        return s.subtitle || "";
      case "keypoint":
        return [s.big || ""].concat(s.bullets || []).filter(Boolean).join("\n");
      case "bilingual":
        return (s.items || []).map(function(x) {
          return (x.en || "") + " | " + (x.ar || "");
        }).join("\n") + (s.explanation ? "\n" + L("\u0634\u0631\u062D: ", "Explain: ") + s.explanation : "");
      case "steps":
        return (s.steps || []).map(function(x) {
          return x.label + (x.text ? ": " + x.text : "");
        }).join("\n");
      case "terms":
        return (s.terms || []).map(function(x) {
          return x.term + ": " + x.def;
        }).join("\n");
      case "compare":
        return L("\u064A\u0633\u0627\u0631: ", "Left: ") + (s.left && s.left.title || "") + "\n" + (s.left && s.left.items || []).join("\n") + "\n---\n" + L("\u064A\u0645\u064A\u0646: ", "Right: ") + (s.right && s.right.title || "") + "\n" + (s.right && s.right.items || []).join("\n");
      case "table":
        return [(s.headers || []).join(" | ")].concat((s.rows || []).map(function(r) {
          return r.join(" | ");
        })).join("\n");
      case "image":
        return s.subtitle || s.caption || "";
      default:
        return [s.claim || ""].concat(s.bullets || []).filter(function(x) {
          return x !== "";
        }).join("\n");
    }
  }
  function lines(t) {
    return String(t || "").split("\n").map(function(x) {
      return x.trim();
    }).filter(Boolean);
  }
  function applyBody(s, text) {
    var ls = lines(text);
    switch (s.layout) {
      case "title":
        s.subtitle = text.trim();
        break;
      case "keypoint":
        s.big = ls[0] || "";
        s.bullets = ls.slice(1);
        break;
      case "bilingual": {
        var expl = "";
        s.items = ls.filter(function(x) {
          if (/^(شرح|Explain):/.test(x)) {
            expl = x.replace(/^(شرح|Explain):\s*/, "");
            return false;
          }
          return true;
        }).map(function(x) {
          var p = x.split("|");
          return { en: (p[0] || "").trim(), ar: (p.slice(1).join("|") || "").trim() };
        });
        if (expl) s.explanation = expl;
        break;
      }
      case "steps":
        s.steps = ls.map(function(x) {
          var i = x.indexOf(":");
          return i > 0 ? { label: x.slice(0, i).trim(), text: x.slice(i + 1).trim() } : { label: x, text: "" };
        });
        break;
      case "terms":
        s.terms = ls.map(function(x) {
          var i = x.indexOf(":");
          return i > 0 ? { term: x.slice(0, i).trim(), def: x.slice(i + 1).trim() } : { term: x, def: "" };
        });
        break;
      case "compare": {
        var parts = String(text || "").split(/\n---\n/);
        var side = function(chunk, old) {
          var cl = lines(chunk);
          var head = cl[0] || "";
          var m = head.match(/^(يسار|يمين|Left|Right):\s*(.*)$/);
          return Object.assign({}, old || {}, { title: m ? m[2] : old && old.title || "", items: m ? cl.slice(1) : cl });
        };
        s.left = side(parts[0], s.left);
        s.right = side(parts[1] || "", s.right);
        break;
      }
      case "table": {
        var rows = ls.map(function(x) {
          return x.split("|").map(function(c) {
            return c.trim();
          });
        });
        s.headers = rows[0] || [];
        s.rows = rows.slice(1);
        break;
      }
      case "image":
        s.subtitle = text.trim();
        break;
      default:
        s.claim = "";
        s.bullets = ls;
    }
    s._edited = true;
    return s;
  }
  var DRAFT_KEY = "apex-ppt-studio-drafts";
  function listDrafts() {
    try {
      return JSON.parse(localStorage.getItem(DRAFT_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }
  function stripSlides(slides) {
    return (slides || []).map(function(s) {
      var c = clone(s);
      if (Array.isArray(c.images)) c.images = c.images.map(function(im) {
        var o = Object.assign({}, im);
        delete o.data;
        return o;
      });
      return c;
    });
  }
  function saveDraft(draft) {
    var all = listDrafts();
    var i = all.findIndex(function(d) {
      return d.id === draft.id;
    });
    var rec = Object.assign({}, draft, { slides: stripSlides(draft.slides), updated: Date.now() });
    if (i >= 0) all[i] = rec;
    else all.unshift(rec);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(all.slice(0, 30)));
    return rec;
  }
  function deleteDraft(id) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(listDrafts().filter(function(d) {
      return d.id !== id;
    })));
  }
  var prefKey = function(player) {
    return "apex-btn-prefs:" + player;
  };
  function loadButtonPrefs(player, defaults) {
    var d = defaults || {};
    var base = { order: (d.order || []).slice(), hidden: (d.hidden || []).slice(), pinned: (d.pinned || []).slice(), focus: !!d.focus };
    try {
      var saved = JSON.parse(localStorage.getItem(prefKey(player)) || "null");
      if (!saved) return base;
      var known = new Set(base.order);
      var order = (saved.order || []).filter(function(x) {
        return known.has(x);
      });
      base.order.forEach(function(x) {
        if (!order.includes(x)) order.push(x);
      });
      return {
        order,
        hidden: (saved.hidden || []).filter(function(x) {
          return known.has(x);
        }),
        pinned: (saved.pinned || []).filter(function(x) {
          return known.has(x);
        }),
        focus: !!saved.focus
      };
    } catch (e) {
      return base;
    }
  }
  function saveButtonPrefs(player, prefs) {
    try {
      localStorage.setItem(prefKey(player), JSON.stringify(prefs));
    } catch (e) {
    }
  }
  function openButtonCustomizer(opts) {
    var items = opts.items, prefs = clone(opts.prefs), defaults = clone(opts.defaults);
    var byId = {};
    items.forEach(function(x) {
      byId[x.id] = x;
    });
    var list = h("div");
    var focusCb = h("input", { type: "checkbox", checked: prefs.focus });
    var overlay = h("div", { class: "aps-modal", role: "dialog", "aria-modal": "true", "aria-label": L("\u062A\u062E\u0635\u064A\u0635 \u0627\u0644\u0623\u0632\u0631\u0627\u0631", "Customize buttons") });
    function commit() {
      saveButtonPrefs(opts.player, prefs);
      if (opts.onChange) opts.onChange(clone(prefs));
      render();
    }
    function render() {
      list.textContent = "";
      prefs.order.forEach(function(id, i) {
        var it = byId[id];
        if (!it) return;
        var hidden = prefs.hidden.includes(id), pinned = prefs.pinned.includes(id);
        var mk = function(txt, label, fn, dis, pressed) {
          return h("button", {
            type: "button",
            "aria-label": label,
            title: label,
            disabled: !!dis,
            "aria-pressed": pressed == null ? null : String(!!pressed),
            onclick: fn
          }, txt);
        };
        list.append(h(
          "div",
          { class: "aps-brow", "data-btn-id": id },
          h("span", { class: "grow" }, it.label + (it.essential ? " \u{1F512}" : "")),
          mk("\u2191", L("\u062A\u0642\u062F\u064A\u0645", "Move up") + ": " + it.label, function() {
            if (i > 0) {
              var t = prefs.order[i - 1];
              prefs.order[i - 1] = id;
              prefs.order[i] = t;
              commit();
            }
          }, i === 0),
          mk("\u2193", L("\u062A\u0623\u062E\u064A\u0631", "Move down") + ": " + it.label, function() {
            if (i < prefs.order.length - 1) {
              var t = prefs.order[i + 1];
              prefs.order[i + 1] = id;
              prefs.order[i] = t;
              commit();
            }
          }, i === prefs.order.length - 1),
          mk(pinned ? "\u{1F4CC}" : "\u{1F4CD}", L("\u062A\u062B\u0628\u064A\u062A \u0641\u064A \u0627\u0644\u0634\u0631\u064A\u0637", "Pin to toolbar") + ": " + it.label, function() {
            prefs.pinned = pinned ? prefs.pinned.filter(function(x) {
              return x !== id;
            }) : prefs.pinned.concat(id);
            commit();
          }, !!it.essential, pinned),
          mk(hidden ? "\u{1F648}" : "\u{1F441}", (hidden ? L("\u0625\u0638\u0647\u0627\u0631", "Show") : L("\u0625\u062E\u0641\u0627\u0621", "Hide")) + ": " + it.label, function() {
            prefs.hidden = hidden ? prefs.hidden.filter(function(x) {
              return x !== id;
            }) : prefs.hidden.concat(id);
            commit();
          }, !!it.essential, hidden)
        ));
      });
      focusCb.checked = prefs.focus;
    }
    focusCb.addEventListener("change", function() {
      prefs.focus = focusCb.checked;
      commit();
    });
    var sheet = h(
      "div",
      { class: "aps-sheet" },
      h("h3", null, L("\u062A\u062E\u0635\u064A\u0635 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u2014 \u0625\u062E\u0641\u0627\u0621/\u062A\u0631\u062A\u064A\u0628/\u062A\u062B\u0628\u064A\u062A", "Customize buttons \u2014 hide / reorder / pin")),
      h("p", { class: "small muted" }, L(
        "\u062A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643 \u0644\u0643\u0644 \u0645\u0634\u063A\u0651\u0644 \u0648\u062A\u0628\u0642\u0649 \u0628\u0639\u062F \u0627\u0644\u062A\u062D\u062F\u064A\u062B. \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0623\u0633\u0627\u0633\u064A\u0629 \u{1F512} \u0644\u0627 \u062A\u062E\u062A\u0641\u064A \u062D\u062A\u0649 \u064A\u0628\u0642\u0649 \u0637\u0631\u064A\u0642 \u0644\u0644\u0631\u062C\u0648\u0639.",
        "Saved on your device per player and kept across updates. Essential \u{1F512} buttons never disappear, so there is always a way back."
      )),
      list,
      h("label", { class: "aps-brow aps-check" }, focusCb, h("span", { class: "grow" }, L("\u0648\u0636\u0639 \u0627\u0644\u062A\u0631\u0643\u064A\u0632: \u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0639\u0627\u0626\u0645\u0629", "Focus mode: hide floating buttons"))),
      h(
        "div",
        { class: "aps-bar", style: { marginTop: "10px" } },
        h("button", { type: "button", onclick: function() {
          prefs = clone(defaults);
          commit();
        } }, L("\u21BA \u0625\u0639\u0627\u062F\u0629 \u0644\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A", "\u21BA Reset to default")),
        h("button", { type: "button", onclick: function() {
          overlay.remove();
        } }, L("\u062A\u0645", "Done"))
      )
    );
    overlay.append(sheet);
    overlay.addEventListener("click", function(e) {
      if (e.target === overlay) overlay.remove();
    });
    document.querySelectorAll(".aps-modal").forEach(function(m) {
      m.remove();
    });
    window.addEventListener("hashchange", function() {
      overlay.remove();
    }, { once: true });
    document.body.append(overlay);
    render();
    return overlay;
  }
  var FONT_STEPS = [0.85, 1, 1.15, 1.3, 1.45, 1.55, 1.8];
  function mountEditor(host, ctx) {
    var slides = ctx.slides;
    var sel = Math.min(ctx.startAt || 0, Math.max(0, slides.length - 1));
    var undoStack = [], redoStack = [];
    var root = h("div", { class: "aps-ed", "data-aps-editor": "1" });
    host.append(root);
    var strip = h("div", { class: "aps-strip", role: "listbox", "aria-label": L("\u0627\u0644\u0634\u0631\u0627\u0626\u062D", "Slides") });
    var prev = h("div", { class: "aps-prev", "aria-label": L("\u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Slide preview") });
    var warn = h("div", { class: "aps-warn", role: "status" });
    var titleIn = h("input", { type: "text", "aria-label": L("\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Slide title"), style: { direction: "auto" } });
    var bodyIn = h("textarea", { rows: 5, "aria-label": L("\u0646\u0635 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Slide body"), style: { direction: "auto" } });
    var notesIn = h("textarea", { rows: 2, "aria-label": L("\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B", "Speaker notes"), style: { direction: "auto" } });
    var fontPct = h("span", { dir: "ltr", class: "small" });
    var typoBox = h("div", { class: "aps-typo" });
    var bar = h("div", { class: "aps-bar" });
    function snapshot() {
      return clone(slides);
    }
    function pushHistory() {
      undoStack.push(snapshot());
      if (undoStack.length > 50) undoStack.shift();
      redoStack = [];
    }
    function changed() {
      if (ctx.onChange) ctx.onChange(slides, sel);
      render();
    }
    function mutate(fn) {
      pushHistory();
      fn();
      changed();
    }
    var cur = function() {
      return slides[sel];
    };
    var typo = function() {
      var s = cur();
      if (!s._typo) s._typo = {};
      return s._typo;
    };
    var globalScale = function() {
      return ctx.getFontScale ? ctx.getFontScale() || 1.3 : 1.3;
    };
    function renderPreview() {
      var s = cur();
      if (!s) {
        prev.textContent = "";
        return;
      }
      var t = s._typo || {};
      var gs = globalScale(), sc = t.scale || 1;
      prev.textContent = "";
      var title = h("div", { class: "t", dir: "auto" }, s.title || L("(\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646)", "(untitled)"));
      title.style.fontSize = Math.round(21 * gs * sc * (t.title || 1)) + "px";
      title.style.textAlign = t.align ? { l: "left", ctr: "center", r: "right", just: "justify" }[t.align] : "";
      if (t.titleColor) title.style.color = t.titleColor;
      var body = h("div", { class: "b", dir: "auto" }, bodyOf(s));
      body.style.fontSize = Math.round(13.5 * gs * sc * (t.body || 1)) + "px";
      body.style.textAlign = title.style.textAlign;
      if (t.color) body.style.color = t.color;
      if (t.bold) body.style.fontWeight = "700";
      prev.append(title, body);
      requestAnimationFrame(function() {
        var over = prev.scrollHeight > prev.clientHeight + 4;
        var old = prev.querySelector(".ov");
        if (old) old.remove();
        if (over) prev.append(h("span", { class: "ov" }, L("\u26A0 \u0627\u0644\u0646\u0635 \u064A\u0641\u064A\u0636 \u0639\u0646 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u2014 \u0635\u063A\u0651\u0631 \u0627\u0644\u062E\u0637 \u0623\u0648 \u0627\u062E\u062A\u0635\u0631", "\u26A0 Text overflows the slide \u2014 shrink font or shorten")));
        warn.textContent = over ? L(
          "\u26A0 \u0641\u064A\u0636 \u0646\u0635 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0639\u0646\u062F \u062D\u062C\u0645 \u0627\u0644\u062E\u0637 \u0627\u0644\u062D\u0627\u0644\u064A\u061B \u0644\u0646 \u064A\u064F\u0642\u0635\u0651 \u0628\u0635\u0645\u062A \u2014 \u0635\u063A\u0651\u0631 \u0627\u0644\u062E\u0637 \u0623\u0648 \u0642\u0633\u0651\u0645 \u0627\u0644\u0634\u0631\u064A\u062D\u0629.",
          "\u26A0 This slide overflows at the current font size; it will not be silently clipped \u2014 shrink the font or split the slide."
        ) : "";
      });
    }
    function slider(label, get, set) {
      var val = h("span", { dir: "ltr", class: "small" }, Math.round(get() * 100) + "%");
      var input = h("input", { type: "range", min: 70, max: 160, step: 5, value: Math.round(get() * 100), "aria-label": label });
      var pushed = false;
      input.addEventListener("input", function() {
        if (!pushed) {
          pushHistory();
          pushed = true;
        }
        set(Number(input.value) / 100);
        val.textContent = input.value + "%";
        if (ctx.onChange) ctx.onChange(slides, sel);
        renderPreview();
      });
      input.addEventListener("change", function() {
        pushed = false;
        render();
      });
      return h("div", null, h("label", { class: "small" }, label), h("div", { class: "row" }, input, val));
    }
    function renderTypo() {
      var s = cur();
      typoBox.textContent = "";
      if (!s) return;
      var t = s._typo || {};
      var alignSel = h(
        "select",
        { "aria-label": L("\u0645\u062D\u0627\u0630\u0627\u0629 \u0627\u0644\u0646\u0635", "Text alignment") },
        [["", L("\u062A\u0644\u0642\u0627\u0626\u064A", "Auto")], ["r", L("\u064A\u0645\u064A\u0646", "Right")], ["ctr", L("\u0648\u0633\u0637", "Center")], ["l", L("\u064A\u0633\u0627\u0631", "Left")], ["just", L("\u0636\u0628\u0637", "Justify")]].map(function(o) {
          return h("option", { value: o[0], selected: (t.align || "") === o[0] }, o[1]);
        })
      );
      alignSel.addEventListener("change", function() {
        mutate(function() {
          typo().align = alignSel.value || void 0;
          cur()._edited = true;
        });
      });
      var colorIn = function(label, key) {
        var input = h("input", { type: "color", value: t[key] || "#ffffff", "aria-label": label });
        input.addEventListener("change", function() {
          mutate(function() {
            typo()[key] = input.value;
            cur()._edited = true;
          });
        });
        var clear = h(
          "button",
          { type: "button", onclick: function() {
            mutate(function() {
              delete typo()[key];
              cur()._edited = true;
            });
          } },
          L("\u0627\u0641\u062A\u0631\u0627\u0636\u064A", "Default")
        );
        return h("div", null, h("label", { class: "small" }, label), h("div", { class: "row" }, input, clear));
      };
      var boldCb = h("input", { type: "checkbox", checked: !!t.bold, "aria-label": L("\u0646\u0635 \u0623\u062A\u062E\u0646", "Bold body text") });
      boldCb.addEventListener("change", function() {
        mutate(function() {
          typo().bold = boldCb.checked || void 0;
          cur()._edited = true;
        });
      });
      typoBox.append(
        h(
          "label",
          { class: "aps-check" },
          boldCb,
          h("span", null, L("\u0646\u0635 \u0623\u062A\u062E\u0646 (\u0627\u062D\u062A\u0631\u0627\u0641\u064A)", "Bold body text (professional)"))
        ),
        slider(
          L("\u062E\u0637 \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "This slide font"),
          function() {
            return (cur()._typo || {}).scale || 1;
          },
          function(v) {
            typo().scale = v;
            cur()._edited = true;
          }
        ),
        slider(
          L("\u062E\u0637 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", "Title font"),
          function() {
            return (cur()._typo || {}).title || 1;
          },
          function(v) {
            typo().title = v;
            cur()._edited = true;
          }
        ),
        slider(
          L("\u062E\u0637 \u0627\u0644\u0646\u0635", "Body font"),
          function() {
            return (cur()._typo || {}).body || 1;
          },
          function(v) {
            typo().body = v;
            cur()._edited = true;
          }
        ),
        h("div", null, h("label", { class: "small" }, L("\u0627\u0644\u0645\u062D\u0627\u0630\u0627\u0629", "Alignment")), alignSel),
        colorIn(L("\u0644\u0648\u0646 \u0627\u0644\u0646\u0635", "Body colour"), "color"),
        colorIn(L("\u0644\u0648\u0646 \u0627\u0644\u0639\u0646\u0648\u0627\u0646", "Title colour"), "titleColor")
      );
    }
    function render() {
      var s = cur();
      strip.textContent = "";
      slides.forEach(function(sl, i) {
        var keep = h("input", {
          type: "checkbox",
          checked: sl._keep !== false,
          "aria-label": L("\u062A\u0636\u0645\u064A\u0646 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Include slide") + " " + (i + 1)
        });
        keep.addEventListener("click", function(e) {
          e.stopPropagation();
        });
        keep.addEventListener("change", function() {
          sl._keep = keep.checked;
          if (ctx.onChange) ctx.onChange(slides, sel);
        });
        var chip = h(
          "button",
          {
            type: "button",
            class: "aps-chip" + (i === sel ? " on" : ""),
            role: "option",
            "aria-selected": String(i === sel),
            "data-slide": i,
            onclick: function() {
              sel = i;
              render();
            }
          },
          h("span", { dir: "ltr" }, i + 1 + " / " + slides.length),
          keep,
          h("b", { dir: "auto" }, sl.title || L("(\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646)", "(untitled)"))
        );
        strip.append(chip);
      });
      if (document.activeElement !== titleIn) titleIn.value = s ? s.title || "" : "";
      if (document.activeElement !== bodyIn) bodyIn.value = s ? bodyOf(s) : "";
      if (document.activeElement !== notesIn) notesIn.value = s ? s.notes || "" : "";
      fontPct.textContent = Math.round(globalScale() * 100) + "%";
      renderBar();
      renderPreview();
      renderTypo();
    }
    function btn(txt, label, fn, dis) {
      return h("button", { type: "button", "aria-label": label, title: label, disabled: !!dis, onclick: fn }, txt);
    }
    function stepFont(d) {
      var c = globalScale();
      var next = FONT_STEPS.reduce(function(best, v) {
        return d > 0 ? v > c + 1e-9 && (best === null || v < best) ? v : best : v < c - 1e-9 && (best === null || v > best) ? v : best;
      }, null);
      if (next === null || !ctx.setFontScale) return;
      ctx.setFontScale(next);
      changed();
    }
    function renderBar() {
      bar.textContent = "";
      bar.append(
        btn("\u21A9 " + L("\u062A\u0631\u0627\u062C\u0639", "Undo"), L("\u062A\u0631\u0627\u062C\u0639", "Undo"), function() {
          if (!undoStack.length) return;
          redoStack.push(snapshot());
          var prevSlides = undoStack.pop();
          slides.length = 0;
          prevSlides.forEach(function(x) {
            slides.push(x);
          });
          sel = Math.min(sel, slides.length - 1);
          changed();
        }, !undoStack.length),
        btn("\u21AA " + L("\u0625\u0639\u0627\u062F\u0629", "Redo"), L("\u0625\u0639\u0627\u062F\u0629", "Redo"), function() {
          if (!redoStack.length) return;
          undoStack.push(snapshot());
          var nextSlides = redoStack.pop();
          slides.length = 0;
          nextSlides.forEach(function(x) {
            slides.push(x);
          });
          sel = Math.min(sel, slides.length - 1);
          changed();
        }, !redoStack.length),
        btn("\uFF0B " + L("\u0634\u0631\u064A\u062D\u0629", "Slide"), L("\u0625\u0636\u0627\u0641\u0629 \u0634\u0631\u064A\u062D\u0629", "Add slide"), function() {
          mutate(function() {
            slides.splice(sel + 1, 0, {
              layout: "bullets",
              kind: "content",
              title: L("\u0634\u0631\u064A\u062D\u0629 \u062C\u062F\u064A\u062F\u0629", "New slide"),
              bullets: [L("\u0627\u0643\u062A\u0628 \u0647\u0646\u0627", "Write here")],
              notes: "",
              pg: [],
              _edited: true
            });
            sel++;
          });
        }),
        btn("\u29C9 " + L("\u062A\u0643\u0631\u0627\u0631", "Duplicate"), L("\u062A\u0643\u0631\u0627\u0631 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Duplicate slide"), function() {
          mutate(function() {
            var c = clone(cur());
            c._edited = true;
            slides.splice(sel + 1, 0, c);
            sel++;
          });
        }, !slides.length),
        btn("\u2191", L("\u062A\u0642\u062F\u064A\u0645 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Move slide up"), function() {
          if (sel > 0) mutate(function() {
            var t = slides[sel - 1];
            slides[sel - 1] = slides[sel];
            slides[sel] = t;
            sel--;
          });
        }, sel === 0),
        btn("\u2193", L("\u062A\u0623\u062E\u064A\u0631 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Move slide down"), function() {
          if (sel < slides.length - 1) mutate(function() {
            var t = slides[sel + 1];
            slides[sel + 1] = slides[sel];
            slides[sel] = t;
            sel++;
          });
        }, sel >= slides.length - 1),
        btn("\u{1F5D1} " + L("\u062D\u0630\u0641", "Delete"), L("\u062D\u0630\u0641 \u0627\u0644\u0634\u0631\u064A\u062D\u0629", "Delete slide"), function() {
          if (slides.length <= 1) {
            warn.textContent = L("\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0622\u062E\u0631 \u0634\u0631\u064A\u062D\u0629.", "Cannot delete the last slide.");
            return;
          }
          if (!window.confirm(L("\u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0646\u0647\u0627\u0626\u064A\u0627\u064B \u0645\u0646 \u0627\u0644\u0639\u0631\u0636\u061F (\u064A\u0645\u0643\u0646 \u0627\u0644\u062A\u0631\u0627\u062C\u0639)", "Delete this slide from the deck? (undo available)"))) return;
          mutate(function() {
            slides.splice(sel, 1);
            sel = Math.max(0, sel - 1);
          });
        }, slides.length <= 1),
        h("span", { class: "small" }, L("\u062E\u0637 \u0627\u0644\u0639\u0631\u0636:", "Deck font:")),
        btn("A\u2212", L("\u062A\u0635\u063A\u064A\u0631 \u062E\u0637 \u0627\u0644\u0639\u0631\u0636 \u0643\u0644\u0647", "Smaller deck font"), function() {
          stepFont(-1);
        }),
        fontPct,
        btn("A+", L("\u062A\u0643\u0628\u064A\u0631 \u062E\u0637 \u0627\u0644\u0639\u0631\u0636 \u0643\u0644\u0647", "Larger deck font"), function() {
          stepFont(1);
        })
      );
      if (ctx.onSaveDraft) {
        bar.append(btn(
          "\u{1F4BE} " + L("\u062D\u0641\u0638 \u0645\u0633\u0648\u062F\u0629", "Save draft"),
          L("\u062D\u0641\u0638 \u0645\u0633\u0648\u062F\u0629 \u0623\u0648\u0641\u0644\u0627\u064A\u0646 \u0644\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0644\u0627\u062D\u0642\u0627\u064B", "Save offline draft to continue later"),
          function() {
            ctx.onSaveDraft(slides);
          }
        ));
      }
    }
    var textPushed = false;
    var textEdit = function(apply) {
      return function() {
        if (!textPushed) {
          pushHistory();
          textPushed = true;
        }
        apply();
        if (ctx.onChange) ctx.onChange(slides, sel);
        renderPreview();
        strip.querySelectorAll(".aps-chip b").forEach(function(b, i) {
          if (slides[i]) b.textContent = slides[i].title || "";
        });
      };
    };
    titleIn.addEventListener("input", textEdit(function() {
      cur().title = titleIn.value;
      cur()._edited = true;
    }));
    bodyIn.addEventListener("input", textEdit(function() {
      applyBody(cur(), bodyIn.value);
    }));
    notesIn.addEventListener("input", textEdit(function() {
      cur().notes = notesIn.value;
      cur()._edited = true;
    }));
    [titleIn, bodyIn, notesIn].forEach(function(el) {
      el.addEventListener("change", function() {
        textPushed = false;
        render();
      });
      el.addEventListener("blur", function() {
        textPushed = false;
      });
    });
    root.append(
      h("div", { class: "small muted" }, L(
        "\u0645\u062D\u0631\u0631 \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u2014 \u0639\u062F\u0651\u0644 \u0627\u0644\u0639\u0646\u0648\u0627\u0646 \u0648\u0627\u0644\u0646\u0635\u060C \u0631\u062A\u0651\u0628\u060C \u0643\u0631\u0651\u0631\u060C \u0627\u062D\u0630\u0641\u060C \u0648\u0643\u0644 \u062A\u063A\u064A\u064A\u0631 \u064A\u064F\u0637\u0628\u0642 \u0639\u0644\u0649 \u0627\u0644\u0645\u0644\u0641 \u0628\u0644\u0627 \u0625\u0639\u0627\u062F\u0629 \u062A\u0648\u0644\u064A\u062F.",
        "Slide editor \u2014 edit title and body, reorder, duplicate, delete; every change applies to the file without regenerating."
      )),
      bar,
      strip,
      prev,
      warn,
      h("label", { class: "small" }, L("\u0627\u0644\u0639\u0646\u0648\u0627\u0646", "Title")),
      titleIn,
      h("label", { class: "small" }, L("\u0627\u0644\u0646\u0635 (\u0633\u0637\u0631 \u0644\u0643\u0644 \u0646\u0642\u0637\u0629)", "Body (one line per point)")),
      bodyIn,
      h("details", null, h("summary", null, L("\u062E\u0637 \u0645\u062A\u0642\u062F\u0645: \u0634\u0631\u064A\u062D\u0629/\u0639\u0646\u0648\u0627\u0646/\u0646\u0635\u060C \u0645\u062D\u0627\u0630\u0627\u0629\u060C \u0644\u0648\u0646", "Advanced type: slide/title/body, alignment, colour")), typoBox),
      h("label", { class: "small" }, L("\u0645\u0644\u0627\u062D\u0638\u0627\u062A \u0627\u0644\u0645\u062A\u062D\u062F\u062B", "Speaker notes")),
      notesIn
    );
    render();
    return { refresh: render, getSlides: function() {
      return slides;
    }, getSel: function() {
      return sel;
    } };
  }
  window.ApexPptStudio = {
    version: "5.298",
    mountEditor,
    bodyOf,
    applyBody,
    listDrafts,
    saveDraft,
    deleteDraft,
    loadButtonPrefs,
    saveButtonPrefs,
    openButtonCustomizer,
    FONT_STEPS
  };
})();
