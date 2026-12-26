/* APEX PPT Studio R2 (v5.298) — lazy module, loaded on first use only.
   Real slide editor (title+body, add/duplicate/reorder/delete, undo/redo,
   per-slide typography, overflow warning), reusable per-player button
   customization (hide/show/reorder/pin/focus/reset, persisted locally),
   and offline editor drafts. No new libraries. */
(function () {
  'use strict';
  if (window.ApexPptStudio) return;
  var ar = function () { return (document.documentElement.lang || 'ar') !== 'en'; };
  var L = function (a, e) { return ar() ? a : e; };
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else if (k === 'checked' || k === 'disabled' || k === 'hidden' || k === 'open') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) el.append(x.nodeType ? x : document.createTextNode(String(x))); });
      else el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  /* v5.414: JSON fallback turned Uint8Array image data into a plain object
     JSZip rejects (src-3-1.jpeg) — fallback clone is binary-safe. */
  var clone = function (x) {
    try { return structuredClone(x); } catch (e) {
      var c = function (v) {
        if (v == null || typeof v !== 'object') return v;
        if (v instanceof Uint8Array) return new Uint8Array(v);
        if (typeof ArrayBuffer !== 'undefined' && v instanceof ArrayBuffer) return v.slice(0);
        if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView && ArrayBuffer.isView(v)) return new v.constructor(v);
        if (typeof Blob !== 'undefined' && v instanceof Blob) return v;
        if (Array.isArray(v)) return v.map(c);
        var o = {}; Object.keys(v).forEach(function (k) { if (typeof v[k] !== 'function' && v[k] !== undefined) o[k] = c(v[k]); }); return o;
      };
      return c(x);
    }
  };

  if (!document.getElementById('aps-css')) {
    var st = document.createElement('style'); st.id = 'aps-css';
    st.textContent = [
      '.aps-ed{display:flex;flex-direction:column;gap:8px}',
      '.aps-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
      '.aps-bar button{min-height:38px;padding:5px 10px;border-radius:10px;border:1px solid var(--border,#cbd5e1);background:var(--surface2,#f1f5f9);color:inherit;cursor:pointer;font-size:.85rem}',
      '.aps-bar button:disabled{opacity:.4}',
      '.aps-strip{display:flex;gap:6px;overflow-x:auto;padding:4px 2px;scrollbar-width:thin}',
      '.aps-chip{flex:0 0 auto;max-width:150px;padding:6px 8px;border-radius:10px;border:2px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:inherit;cursor:pointer;text-align:start;font-size:.75rem;line-height:1.35}',
      '.aps-chip.on{border-color:var(--accent,#2563eb)}',
      '.aps-chip b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.aps-prev{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:linear-gradient(135deg,#1e1b4b,#312e81 55%,#0f766e);color:#fff;padding:14px 16px;box-sizing:border-box}',
      '.aps-prev .t{font-weight:800;line-height:1.3;margin-bottom:8px;overflow-wrap:break-word}',
      '.aps-prev .b{line-height:1.55;white-space:pre-wrap;overflow-wrap:break-word}',
      '.aps-prev .ov{position:absolute;inset-inline-end:8px;bottom:8px;background:#b45309;color:#fff;border-radius:8px;padding:3px 8px;font-size:.72rem}',
      '.aps-ed input[type=text],.aps-ed textarea,.aps-ed select{width:100%;box-sizing:border-box;border:1px solid var(--border,#cbd5e1);border-radius:10px;padding:9px;background:var(--surface,#fff);color:inherit;font:inherit}',
      '.aps-ed label.small{display:block;margin:6px 0 3px;font-size:.8rem;opacity:.85}',
      '.aps-typo{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
      '.aps-typo .row{display:flex;align-items:center;gap:6px}',
      '.aps-typo input[type=range]{flex:1;min-width:0}',
      '.aps-warn{color:#b45309;font-size:.82rem;min-height:1em}',
      '.aps-modal{position:fixed;inset:0;z-index:100000;background:rgba(2,6,23,.55);display:flex;align-items:flex-end;justify-content:center}',
      '.aps-sheet{background:var(--surface,#fff);color:var(--text,#111);width:min(560px,100%);max-height:88dvh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;box-sizing:border-box}',
      '.aps-brow{display:flex;align-items:center;gap:6px;padding:7px 4px;border-bottom:1px solid var(--border,#e5e7eb)}',
      '.aps-brow .grow{flex:1;min-width:0}',
      '.aps-brow button{min-width:40px;min-height:40px;border-radius:10px;border:1px solid var(--border,#cbd5e1);background:var(--surface2,#f1f5f9);color:inherit;cursor:pointer}',
      '.aps-brow button[aria-pressed=true]{background:var(--accent,#2563eb);color:#fff}',
      '.aps-check{display:flex;flex-wrap:nowrap;align-items:flex-start;gap:8px;cursor:pointer;text-align:start}',
      '.aps-check>input[type=checkbox]{flex:0 0 auto;width:24px;height:24px;margin:2px 0 0;padding:0}',
      '.aps-check>span{flex:1 1 auto;min-width:0;line-height:1.5;overflow-wrap:break-word}',
      '.aps-brow button:disabled{opacity:.35}',
      '.aps-group{border:1px solid var(--border,#cbd5e1);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.aps-group>h4,.aps-group>summary{margin:0;font-size:.95rem;font-weight:800;cursor:pointer;min-height:32px;display:flex;align-items:center;gap:6px}',
      '.aps-group .aps-hint{font-weight:400;font-size:.8rem;opacity:.72}',
      '.aps-stage{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--border,#e5e7eb);font-size:.86rem;line-height:1.5}',
      '.aps-stage .grow{flex:1;min-width:0}',
      '@media(max-width:480px){.aps-typo{grid-template-columns:1fr}}'
    ].join('\n');
    document.head.append(st);
  }

  /* ---------- body text mapping per layout (edit everything, lose nothing) ---------- */
  function bodyOf(s) {
    if (!s) return '';
    switch (s.layout) {
      case 'title': return s.subtitle || '';
      case 'keypoint': return [s.big || ''].concat(s.bullets || []).filter(Boolean).join('\n');
      case 'bilingual': return (s.items || []).map(function (x) { return (x.en || '') + ' | ' + (x.ar || ''); }).join('\n')
        + (s.explanation ? '\n' + L('شرح: ', 'Explain: ') + s.explanation : '');
      case 'steps': return (s.steps || []).map(function (x) { return x.label + (x.text ? ': ' + x.text : ''); }).join('\n');
      case 'terms': return (s.terms || []).map(function (x) { return x.term + ': ' + x.def; }).join('\n');
      case 'compare': return L('يسار: ', 'Left: ') + ((s.left && s.left.title) || '') + '\n'
        + ((s.left && s.left.items) || []).join('\n') + '\n---\n' + L('يمين: ', 'Right: ') + ((s.right && s.right.title) || '') + '\n'
        + ((s.right && s.right.items) || []).join('\n');
      case 'table': return [(s.headers || []).join(' | ')].concat((s.rows || []).map(function (r) { return r.join(' | '); })).join('\n');
      case 'image': return s.subtitle || s.caption || '';
      default: return [s.claim || ''].concat(s.bullets || []).filter(function (x) { return x !== ''; }).join('\n');
    }
  }
  function lines(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function applyBody(s, text) {
    var ls = lines(text);
    switch (s.layout) {
      case 'title': s.subtitle = text.trim(); break;
      case 'keypoint': s.big = ls[0] || ''; s.bullets = ls.slice(1); break;
      case 'bilingual': {
        var expl = '';
        s.items = ls.filter(function (x) { if (/^(شرح|Explain):/.test(x)) { expl = x.replace(/^(شرح|Explain):\s*/, ''); return false; } return true; })
          .map(function (x) { var p = x.split('|'); return { en: (p[0] || '').trim(), ar: (p.slice(1).join('|') || '').trim() }; });
        if (expl) s.explanation = expl;
        break;
      }
      case 'steps': s.steps = ls.map(function (x) { var i = x.indexOf(':'); return i > 0 ? { label: x.slice(0, i).trim(), text: x.slice(i + 1).trim() } : { label: x, text: '' }; }); break;
      case 'terms': s.terms = ls.map(function (x) { var i = x.indexOf(':'); return i > 0 ? { term: x.slice(0, i).trim(), def: x.slice(i + 1).trim() } : { term: x, def: '' }; }); break;
      case 'compare': {
        var parts = String(text || '').split(/\n---\n/);
        var side = function (chunk, old) {
          var cl = lines(chunk); var head = cl[0] || '';
          var m = head.match(/^(يسار|يمين|Left|Right):\s*(.*)$/);
          return Object.assign({}, old || {}, { title: m ? m[2] : (old && old.title) || '', items: m ? cl.slice(1) : cl });
        };
        s.left = side(parts[0], s.left); s.right = side(parts[1] || '', s.right);
        break;
      }
      case 'table': {
        var rows = ls.map(function (x) { return x.split('|').map(function (c) { return c.trim(); }); });
        s.headers = rows[0] || []; s.rows = rows.slice(1);
        break;
      }
      case 'image': s.subtitle = text.trim(); break;
      default: s.claim = ''; s.bullets = ls;
    }
    s._edited = true;
    return s;
  }

  /* ---------- offline drafts ---------- */
  var DRAFT_KEY = 'apex-ppt-studio-drafts';
  function listDrafts() { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || '[]'); } catch (e) { return []; } }
  function stripSlides(slides) {
    return (slides || []).map(function (s) {
      var c = clone(s);
      if (Array.isArray(c.images)) c.images = c.images.map(function (im) {
        var o = Object.assign({}, im); delete o.data; return o;
      });
      return c;
    });
  }
  function saveDraft(draft) {
    var all = listDrafts();
    var i = all.findIndex(function (d) { return d.id === draft.id; });
    var rec = Object.assign({}, draft, { slides: stripSlides(draft.slides), updated: Date.now() });
    if (i >= 0) all[i] = rec; else all.unshift(rec);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(all.slice(0, 30)));
    return rec;
  }
  function deleteDraft(id) {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(listDrafts().filter(function (d) { return d.id !== id; })));
  }

  /* ---------- per-player button preferences (reusable) ---------- */
  var prefKey = function (player) { return 'apex-btn-prefs:' + player; };
  function loadButtonPrefs(player, defaults) {
    var d = defaults || {};
    var base = { order: (d.order || []).slice(), hidden: (d.hidden || []).slice(), pinned: (d.pinned || []).slice(), focus: !!d.focus };
    try {
      var saved = JSON.parse(localStorage.getItem(prefKey(player)) || 'null');
      if (!saved) return base;
      var known = new Set(base.order);
      var order = (saved.order || []).filter(function (x) { return known.has(x); });
      base.order.forEach(function (x) { if (!order.includes(x)) order.push(x); });
      return {
        order: order,
        hidden: (saved.hidden || []).filter(function (x) { return known.has(x); }),
        pinned: (saved.pinned || []).filter(function (x) { return known.has(x); }),
        focus: !!saved.focus
      };
    } catch (e) { return base; }
  }
  function saveButtonPrefs(player, prefs) {
    try { localStorage.setItem(prefKey(player), JSON.stringify(prefs)); } catch (e) { /* storage full: prefs stay in memory */ }
  }
  function openButtonCustomizer(opts) {
    var items = opts.items, prefs = clone(opts.prefs), defaults = clone(opts.defaults);
    var byId = {}; items.forEach(function (x) { byId[x.id] = x; });
    var list = h('div');
    var focusCb = h('input', { type: 'checkbox', checked: prefs.focus });
    var overlay = h('div', { class: 'aps-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('تخصيص الأزرار', 'Customize buttons') });
    function commit() { saveButtonPrefs(opts.player, prefs); if (opts.onChange) opts.onChange(clone(prefs)); render(); }
    function render() {
      list.textContent = '';
      prefs.order.forEach(function (id, i) {
        var it = byId[id]; if (!it) return;
        var hidden = prefs.hidden.includes(id), pinned = prefs.pinned.includes(id);
        var mk = function (txt, label, fn, dis, pressed) {
          return h('button', { type: 'button', 'aria-label': label, title: label, disabled: !!dis,
            'aria-pressed': pressed == null ? null : String(!!pressed), onclick: fn }, txt);
        };
        list.append(h('div', { class: 'aps-brow', 'data-btn-id': id },
          h('span', { class: 'grow' }, it.label + (it.essential ? ' 🔒' : '')),
          mk('↑', L('تقديم', 'Move up') + ': ' + it.label, function () {
            if (i > 0) { var t = prefs.order[i - 1]; prefs.order[i - 1] = id; prefs.order[i] = t; commit(); }
          }, i === 0),
          mk('↓', L('تأخير', 'Move down') + ': ' + it.label, function () {
            if (i < prefs.order.length - 1) { var t = prefs.order[i + 1]; prefs.order[i + 1] = id; prefs.order[i] = t; commit(); }
          }, i === prefs.order.length - 1),
          mk(pinned ? '📌' : '📍', L('تثبيت في الشريط', 'Pin to toolbar') + ': ' + it.label, function () {
            prefs.pinned = pinned ? prefs.pinned.filter(function (x) { return x !== id; }) : prefs.pinned.concat(id); commit();
          }, !!it.essential, pinned),
          mk(hidden ? '🙈' : '👁', (hidden ? L('إظهار', 'Show') : L('إخفاء', 'Hide')) + ': ' + it.label, function () {
            prefs.hidden = hidden ? prefs.hidden.filter(function (x) { return x !== id; }) : prefs.hidden.concat(id); commit();
          }, !!it.essential, hidden)));
      });
      focusCb.checked = prefs.focus;
    }
    focusCb.addEventListener('change', function () { prefs.focus = focusCb.checked; commit(); });
    var sheet = h('div', { class: 'aps-sheet' },
      h('h3', null, L('تخصيص الأزرار — إخفاء/ترتيب/تثبيت', 'Customize buttons — hide / reorder / pin')),
      h('p', { class: 'small muted' }, L('تُحفظ على جهازك لكل مشغّل وتبقى بعد التحديث. الأزرار الأساسية 🔒 لا تختفي حتى يبقى طريق للرجوع.',
        'Saved on your device per player and kept across updates. Essential 🔒 buttons never disappear, so there is always a way back.')),
      list,
      h('label', { class: 'aps-brow aps-check' }, focusCb, h('span', { class: 'grow' }, L('وضع التركيز: إخفاء الأزرار العائمة', 'Focus mode: hide floating buttons'))),
      h('div', { class: 'aps-bar', style: { marginTop: '10px' } },
        h('button', { type: 'button', onclick: function () { prefs = clone(defaults); commit(); } }, L('↺ إعادة للافتراضي', '↺ Reset to default')),
        h('button', { type: 'button', onclick: function () { overlay.remove(); } }, L('تم', 'Done'))));
    overlay.append(sheet);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    // v5.302: sheet must not survive leaving the library/reader (Fariss:
    // «انا بعد طلعته من المكتبة ظاهرة»). Close on any route change, and
    // never stack two sheets.
    document.querySelectorAll('.aps-modal').forEach(function (m) { m.remove(); });
    window.addEventListener('hashchange', function () { overlay.remove(); }, { once: true });
    document.body.append(overlay);
    render();
    return overlay;
  }

  /* ---------- v5.401 organized workspace: four groups, nothing lost ----------
     PPT Studio options live in one workspace with four named groups:
     ١ المصدر والمحتوى · ٢ التصميم · ٣ الحفاظ على المصدر · ٤ متقدم.
     organizeWorkspace MOVES the existing form nodes into the groups
     (appendChild keeps values and listeners), never rebuilds or drops
     them; anything unrecognized lands in «متقدم», still present. The
     actions/status/output rows stay outside the groups, untouched. */
  var WORKSPACE_GROUPS = [
    { id: 'source', ar: '١ · المصدر والمحتوى', en: '1 · Source & content', hintAr: 'الملف أو الموضوع، الصفحات، العدد، اللغة، التعليمات', hintEn: 'File or topic, pages, count, language, instructions', open: true },
    { id: 'design', ar: '٢ · التصميم', en: '2 · Design', hintAr: 'الوضع الاحترافي، القالب، الثيم، حجم الخط', hintEn: 'Professional mode, template, theme, font size', open: true },
    { id: 'preserve', ar: '٣ · الحفاظ على المصدر', en: '3 · Preserve the source', hintAr: 'النقل الحرفي، صور المصدر، الملحق، الشعار', hintEn: 'Verbatim, source pictures, appendix, logo', open: false },
    { id: 'advanced', ar: '٤ · متقدم', en: '4 · Advanced', hintAr: 'المزوّد والمفتاح، التشريح، وبقية الخيارات', hintEn: 'Provider & key, anatomy, everything else', open: false }
  ];
  function classifyWorkspaceNode(node) {
    var cls = ' ' + (node.className || '') + ' ';
    var text = node.textContent || '';
    var has = function (sel) { try { return !!(node.querySelector && node.querySelector(sel)); } catch (e) { return false; } };
    if (node.getAttribute && node.getAttribute('data-ppt-path-note')) return 'design';
    if (has('input[type=password]') || /المزوّد ومفتاح|Provider & API key/.test(text)) return 'advanced';
    if (has('option[value="__topic__"]') || cls.indexOf(' ppt-basics ') >= 0 || has('.ppt-range')) return 'source';
    if (/نقل حرفي|Verbatim:/.test(text)) return 'preserve';
    if (/شرائح ملحق|appendix slides/.test(text)) return 'preserve';
    if (/انسخ صور المصدر|Copy the source pictures/.test(text)) return 'preserve';
    if (/تشريح|BodyParts3D|لقطتي من|anatomy slide|model snapshot/.test(text)) return 'advanced';
    if (/وضع احترافي|Professional mode/.test(text)) return 'design';
    if (cls.indexOf(' ppt-design ') >= 0 || /قالب PPT Studio|PPT Studio template/.test(text)) return 'design';
    if (/^(المصدر|الموضوع|عدد الشرائح|اللغة|تعليمات إضافية|الصفحات)/.test(text.trim())
      || /^(Source|Topic|Slides|Language|Extra instructions|Pages)/.test(text.trim())) return 'source';
    return null; // unclassified -> advanced, never dropped
  }
  function groupShell(g) {
    var title = L(g.ar, g.en);
    if (g.open) return h('section', { class: 'aps-group', 'data-aps-group': g.id, 'aria-label': title },
      h('h4', null, title, h('span', { class: 'aps-hint' }, L(g.hintAr, g.hintEn))));
    return h('details', { class: 'aps-group', 'data-aps-group': g.id },
      h('summary', null, title, h('span', { class: 'aps-hint' }, L(g.hintAr, g.hintEn))));
  }
  function organizeWorkspace(root) {
    if (!root || !root.children) return null;
    if (root.getAttribute && root.getAttribute('data-aps-organized')) return { already: true };
    var kids = Array.prototype.slice.call(root.children);
    var actionsAt = kids.findIndex(function (n) { return (' ' + (n.className || '') + ' ').indexOf(' ppt-actions ') >= 0; });
    var before = actionsAt >= 0 ? kids.slice(0, actionsAt) : kids;
    var candidates = [];
    before.forEach(function (n) {
      if (n.getAttribute && n.getAttribute('data-ppt-advanced')) {
        // dissolve the old single «advanced» wrapper into the four groups
        var body = n.querySelector ? n.querySelector('.ppt-advanced-body') : null;
        Array.prototype.slice.call((body || n).children).forEach(function (c) {
          if (c.tagName !== 'SUMMARY') candidates.push(c);
        });
        n.remove();
      } else candidates.push(n);
    });
    var shells = {}; WORKSPACE_GROUPS.forEach(function (g) { shells[g.id] = groupShell(g); });
    var counts = { source: 0, design: 0, preserve: 0, advanced: 0 }, unclassified = 0;
    candidates.forEach(function (n) {
      var g = classifyWorkspaceNode(n);
      if (!g) { g = 'advanced'; unclassified++; }
      shells[g].append(n); counts[g]++; // move: values + listeners survive
    });
    var anchor = actionsAt >= 0 ? kids[actionsAt] : null;
    WORKSPACE_GROUPS.forEach(function (g) {
      if (anchor && root.insertBefore) root.insertBefore(shells[g.id], anchor); else root.append(shells[g.id]);
    });
    if (root.setAttribute) root.setAttribute('data-aps-organized', '1');
    return { groups: counts, moved: candidates.length, unclassified: unclassified };
  }
  // The creation form is built by apex-ai.js; when this module is loaded
  // (PPT Studio entry / preview), organize any such form that appears.
  // Idempotent per form; moving nodes does not disturb generation state.
  if (typeof MutationObserver !== 'undefined' && document.body) {
    var organizeSeen = function () {
      document.querySelectorAll('[data-ppt-studio-form]:not([data-aps-organized])')
        .forEach(function (f) { try { organizeWorkspace(f); } catch (e) { /* form stays usable ungrouped */ } });
    };
    new MutationObserver(function (records) {
      var hit = records.some(function (r) {
        return Array.prototype.some.call(r.addedNodes || [], function (n) {
          return n.nodeType === 1 && ((n.getAttribute && n.getAttribute('data-ppt-studio-form'))
            || (n.querySelector && n.querySelector('[data-ppt-studio-form]')));
        });
      });
      if (hit) organizeSeen();
    }).observe(document.body, { childList: true, subtree: true });
    organizeSeen();
  }

  /* ---------- delivery status: six separate stages, honest retries ----------
     Renders a createPptDelivery() snapshot (apex-pptx.js): response /
     build / verify / save / register / download, each with its own state.
     Retry buttons resume only the failed stage — «إعادة الحفظ» never
     regenerates or spends the Gemini key, «إعادة التنزيل» reuses the
     same verified file. */
  var STAGE_LABELS = { response: 'استجابة التوليد', build: 'إنشاء ملف PPTX', verify: 'التحقق من الملف',
    save: 'حفظ الملف', register: 'تسجيله في المكتبة', download: 'التنزيل' };
  var STAGE_ICONS = { idle: '○', working: '⏳', done: '✅', failed: '⚠' };
  function mountDeliveryStatus(host, delivery) {
    var box = h('div', { class: 'aps-group', 'data-aps-delivery': '1', role: 'status' },
      h('h4', null, L('حالة الملف — مرحلة مرحلة', 'File status — stage by stage')));
    var rows = h('div'); var actions = h('div', { class: 'aps-bar' });
    box.append(rows, actions); host.append(box);
    function render(snap) {
      snap = snap || delivery.state();
      rows.textContent = ''; actions.textContent = '';
      Object.keys(STAGE_LABELS).forEach(function (id) {
        var st = snap.stages[id] || { status: 'idle' };
        rows.append(h('div', { class: 'aps-stage', 'data-stage': id, 'data-status': st.status },
          h('span', { 'aria-hidden': 'true' }, STAGE_ICONS[st.status] || '○'),
          h('span', { class: 'grow' }, h('b', null, STAGE_LABELS[id]),
            st.message ? h('div', { class: 'small muted' }, st.message) : null)));
      });
      var failedSave = ['build', 'verify', 'save', 'register'].some(function (id) { return snap.stages[id].status === 'failed'; });
      if (failedSave) actions.append(h('button', { type: 'button', 'data-retry': 'save',
        onclick: function () { delivery.retry('save').catch(function () {}).then(function () { render(); }); } },
        L('↻ إعادة الحفظ — دون إعادة توليد ودون استهلاك مفتاح', '↻ Retry save — no regeneration, no key spent')));
      if (snap.stages.download.status === 'failed') actions.append(h('button', { type: 'button', 'data-retry': 'download',
        onclick: function () { delivery.retry('download').catch(function () {}).then(function () { render(); }); } },
        L('↻ إعادة التنزيل — نفس الملف الجاهز', '↻ Retry download — same ready file')));
    }
    render();
    if (delivery.subscribe) delivery.subscribe(render); // live stages, retry button appears on failure
    return { refresh: render, el: box };
  }

  /* ---------- editor ---------- */
  var FONT_STEPS = [0.85, 1.0, 1.15, 1.3, 1.45, 1.55, 1.8];
  function mountEditor(host, ctx) {
    var slides = ctx.slides;
    var sel = Math.min(ctx.startAt || 0, Math.max(0, slides.length - 1));
    var undoStack = [], redoStack = [];
    var root = h('div', { class: 'aps-ed', 'data-aps-editor': '1' });
    host.append(root);
    var strip = h('div', { class: 'aps-strip', role: 'listbox', 'aria-label': L('الشرائح', 'Slides') });
    var prev = h('div', { class: 'aps-prev', 'aria-label': L('معاينة الشريحة', 'Slide preview') });
    var warn = h('div', { class: 'aps-warn', role: 'status' });
    var titleIn = h('input', { type: 'text', 'aria-label': L('عنوان الشريحة', 'Slide title'), style: { direction: 'auto' } });
    var bodyIn = h('textarea', { rows: 5, 'aria-label': L('نص الشريحة', 'Slide body'), style: { direction: 'auto' } });
    var notesIn = h('textarea', { rows: 2, 'aria-label': L('ملاحظات المتحدث', 'Speaker notes'), style: { direction: 'auto' } });
    var fontPct = h('span', { dir: 'ltr', class: 'small' });
    var typoBox = h('div', { class: 'aps-typo' });
    var contentBar = h('div', { class: 'aps-bar' });
    var designBar = h('div', { class: 'aps-bar' });
    var advBar = h('div', { class: 'aps-bar' });
    var preserveBar = h('div', { class: 'aps-bar' });
    var sourceInfo = h('div', { class: 'small muted', dir: 'auto', 'data-aps-source-info': '1' });

    function snapshot() { return clone(slides); }
    function pushHistory() {
      undoStack.push(snapshot()); if (undoStack.length > 50) undoStack.shift();
      redoStack = [];
    }
    function changed() { if (ctx.onChange) ctx.onChange(slides, sel); render(); }
    function mutate(fn) { pushHistory(); fn(); changed(); }
    var cur = function () { return slides[sel]; };
    var typo = function () { var s = cur(); if (!s._typo) s._typo = {}; return s._typo; };
    var globalScale = function () { return ctx.getFontScale ? (ctx.getFontScale() || 1.3) : 1.3; };

    function renderPreview() {
      var s = cur(); if (!s) { prev.textContent = ''; return; }
      var t = s._typo || {};
      var gs = globalScale(), sc = t.scale || 1;
      prev.textContent = '';
      var title = h('div', { class: 't', dir: 'auto' }, s.title || L('(بدون عنوان)', '(untitled)'));
      title.style.fontSize = Math.round(21 * gs * sc * (t.title || 1)) + 'px';
      title.style.textAlign = t.align ? { l: 'left', ctr: 'center', r: 'right', just: 'justify' }[t.align] : '';
      if (t.titleColor) title.style.color = t.titleColor;
      var body = h('div', { class: 'b', dir: 'auto' }, bodyOf(s));
      body.style.fontSize = Math.round(13.5 * gs * sc * (t.body || 1)) + 'px';
      body.style.textAlign = title.style.textAlign;
      if (t.color) body.style.color = t.color;
      if (t.bold) body.style.fontWeight = '700';
      prev.append(title, body);
      requestAnimationFrame(function () {
        var over = prev.scrollHeight > prev.clientHeight + 4;
        var old = prev.querySelector('.ov'); if (old) old.remove();
        if (over) prev.append(h('span', { class: 'ov' }, L('⚠ النص يفيض عن الشريحة — صغّر الخط أو اختصر', '⚠ Text overflows the slide — shrink font or shorten')));
        warn.textContent = over ? L('⚠ فيض نص في هذه الشريحة عند حجم الخط الحالي؛ لن يُقصّ بصمت — صغّر الخط أو قسّم الشريحة.',
          '⚠ This slide overflows at the current font size; it will not be silently clipped — shrink the font or split the slide.') : '';
      });
    }
    function slider(label, get, set) {
      var val = h('span', { dir: 'ltr', class: 'small' }, Math.round(get() * 100) + '%');
      var input = h('input', { type: 'range', min: 70, max: 160, step: 5, value: Math.round(get() * 100), 'aria-label': label });
      var pushed = false;
      input.addEventListener('input', function () {
        if (!pushed) { pushHistory(); pushed = true; }
        set(Number(input.value) / 100); val.textContent = input.value + '%';
        if (ctx.onChange) ctx.onChange(slides, sel);
        renderPreview();
      });
      input.addEventListener('change', function () { pushed = false; render(); });
      return h('div', null, h('label', { class: 'small' }, label), h('div', { class: 'row' }, input, val));
    }
    function renderTypo() {
      var s = cur(); typoBox.textContent = '';
      if (!s) return;
      var t = s._typo || {};
      var alignSel = h('select', { 'aria-label': L('محاذاة النص', 'Text alignment') },
        [['', L('تلقائي', 'Auto')], ['r', L('يمين', 'Right')], ['ctr', L('وسط', 'Center')], ['l', L('يسار', 'Left')], ['just', L('ضبط', 'Justify')]]
          .map(function (o) { return h('option', { value: o[0], selected: (t.align || '') === o[0] }, o[1]); }));
      alignSel.addEventListener('change', function () { mutate(function () { typo().align = alignSel.value || undefined; cur()._edited = true; }); });
      var colorIn = function (label, key) {
        var input = h('input', { type: 'color', value: t[key] || '#ffffff', 'aria-label': label });
        input.addEventListener('change', function () { mutate(function () { typo()[key] = input.value; cur()._edited = true; }); });
        var clear = h('button', { type: 'button', onclick: function () { mutate(function () { delete typo()[key]; cur()._edited = true; }); } },
          L('افتراضي', 'Default'));
        return h('div', null, h('label', { class: 'small' }, label), h('div', { class: 'row' }, input, clear));
      };
      var boldCb = h('input', { type: 'checkbox', checked: !!t.bold, 'aria-label': L('نص أتخن', 'Bold body text') });
      boldCb.addEventListener('change', function () { mutate(function () { typo().bold = boldCb.checked || undefined; cur()._edited = true; }); });
      typoBox.append(
        h('label', { class: 'aps-check' }, boldCb,
          h('span', null, L('نص أتخن (احترافي)', 'Bold body text (professional)'))),
        slider(L('خط هذه الشريحة', 'This slide font'), function () { return (cur()._typo || {}).scale || 1; },
          function (v) { typo().scale = v; cur()._edited = true; }),
        slider(L('خط العنوان', 'Title font'), function () { return (cur()._typo || {}).title || 1; },
          function (v) { typo().title = v; cur()._edited = true; }),
        slider(L('خط النص', 'Body font'), function () { return (cur()._typo || {}).body || 1; },
          function (v) { typo().body = v; cur()._edited = true; }),
        h('div', null, h('label', { class: 'small' }, L('المحاذاة', 'Alignment')), alignSel),
        colorIn(L('لون النص', 'Body colour'), 'color'),
        colorIn(L('لون العنوان', 'Title colour'), 'titleColor'));
    }
    function render() {
      var s = cur();
      strip.textContent = '';
      slides.forEach(function (sl, i) {
        var keep = h('input', { type: 'checkbox', checked: sl._keep !== false,
          'aria-label': L('تضمين الشريحة', 'Include slide') + ' ' + (i + 1) });
        keep.addEventListener('click', function (e) { e.stopPropagation(); });
        keep.addEventListener('change', function () { sl._keep = keep.checked; if (ctx.onChange) ctx.onChange(slides, sel); });
        var chip = h('button', { type: 'button', class: 'aps-chip' + (i === sel ? ' on' : ''), role: 'option',
          'aria-selected': String(i === sel), 'data-slide': i,
          onclick: function () { sel = i; render(); } },
          h('span', { dir: 'ltr' }, (i + 1) + ' / ' + slides.length), keep,
          h('b', { dir: 'auto' }, sl.title || L('(بدون عنوان)', '(untitled)')));
        strip.append(chip);
      });
      if (document.activeElement !== titleIn) titleIn.value = s ? (s.title || '') : '';
      if (document.activeElement !== bodyIn) bodyIn.value = s ? bodyOf(s) : '';
      if (document.activeElement !== notesIn) notesIn.value = s ? (s.notes || '') : '';
      fontPct.textContent = Math.round(globalScale() * 100) + '%';
      var kept = slides.filter(function (x) { return x._keep !== false; }).length;
      var srcBits = [L('المضمّنة في الملف: ', 'Included in the file: ') + kept + ' / ' + slides.length];
      if (s && s.pg && s.pg.length) srcBits.push(L('مصدر هذه الشريحة: صفحة/شريحة ', 'This slide source: page/slide ') + s.pg.join('، '));
      if (s && s.citations && s.citations.length) srcBits.push(L('إحالاتها: ', 'Citations: ') + s.citations.map(function (c) { return c.label || c.title || c.sourceId; }).join('؛ '));
      if (s && s.citationStatus === 'warning-no-valid-citation') srcBits.push(L('⚠ بلا إحالة مصدرية صالحة — التحذير مكتوب في ملاحظات المتحدث.', '⚠ No valid source citation — the warning is written into the speaker notes.'));
      sourceInfo.textContent = srcBits.join(' · ');
      renderBar(); renderPreview(); renderTypo();
    }
    function btn(txt, label, fn, dis) {
      return h('button', { type: 'button', 'aria-label': label, title: label, disabled: !!dis, onclick: fn }, txt);
    }
    function stepFont(d) {
      var c = globalScale();
      var next = FONT_STEPS.reduce(function (best, v) {
        return d > 0 ? (v > c + 1e-9 && (best === null || v < best) ? v : best)
          : (v < c - 1e-9 && (best === null || v > best) ? v : best);
      }, null);
      if (next === null || !ctx.setFontScale) return;
      ctx.setFontScale(next); changed();
    }
    function renderBar() {
      contentBar.textContent = ''; designBar.textContent = '';
      advBar.textContent = ''; preserveBar.textContent = '';
      advBar.append(
        btn('↩ ' + L('تراجع', 'Undo'), L('تراجع', 'Undo'), function () {
          if (!undoStack.length) return;
          redoStack.push(snapshot());
          var prevSlides = undoStack.pop();
          slides.length = 0; prevSlides.forEach(function (x) { slides.push(x); });
          sel = Math.min(sel, slides.length - 1); changed();
        }, !undoStack.length),
        btn('↪ ' + L('إعادة', 'Redo'), L('إعادة', 'Redo'), function () {
          if (!redoStack.length) return;
          undoStack.push(snapshot());
          var nextSlides = redoStack.pop();
          slides.length = 0; nextSlides.forEach(function (x) { slides.push(x); });
          sel = Math.min(sel, slides.length - 1); changed();
        }, !redoStack.length));
      contentBar.append(
        btn('＋ ' + L('شريحة', 'Slide'), L('إضافة شريحة', 'Add slide'), function () {
          mutate(function () {
            slides.splice(sel + 1, 0, { layout: 'bullets', kind: 'content', title: L('شريحة جديدة', 'New slide'),
              bullets: [L('اكتب هنا', 'Write here')], notes: '', pg: [], _edited: true });
            sel++;
          });
        }),
        btn('⧉ ' + L('تكرار', 'Duplicate'), L('تكرار الشريحة', 'Duplicate slide'), function () {
          mutate(function () { var c = clone(cur()); c._edited = true; slides.splice(sel + 1, 0, c); sel++; });
        }, !slides.length),
        btn('↑', L('تقديم الشريحة', 'Move slide up'), function () {
          if (sel > 0) mutate(function () { var t = slides[sel - 1]; slides[sel - 1] = slides[sel]; slides[sel] = t; sel--; });
        }, sel === 0),
        btn('↓', L('تأخير الشريحة', 'Move slide down'), function () {
          if (sel < slides.length - 1) mutate(function () { var t = slides[sel + 1]; slides[sel + 1] = slides[sel]; slides[sel] = t; sel++; });
        }, sel >= slides.length - 1),
        btn('🗑 ' + L('حذف', 'Delete'), L('حذف الشريحة', 'Delete slide'), function () {
          if (slides.length <= 1) { warn.textContent = L('لا يمكن حذف آخر شريحة.', 'Cannot delete the last slide.'); return; }
          if (!window.confirm(L('حذف هذه الشريحة نهائياً من العرض؟ (يمكن التراجع)', 'Delete this slide from the deck? (undo available)'))) return;
          mutate(function () { slides.splice(sel, 1); sel = Math.max(0, sel - 1); });
        }, slides.length <= 1));
      designBar.append(
        h('span', { class: 'small' }, L('خط العرض:', 'Deck font:')),
        btn('A−', L('تصغير خط العرض كله', 'Smaller deck font'), function () { stepFont(-1); }),
        fontPct,
        btn('A+', L('تكبير خط العرض كله', 'Larger deck font'), function () { stepFont(1); }));
      if (ctx.onSaveDraft) {
        preserveBar.append(btn('💾 ' + L('حفظ مسودة', 'Save draft'), L('حفظ مسودة أوفلاين للمتابعة لاحقاً', 'Save offline draft to continue later'),
          function () { ctx.onSaveDraft(slides); }));
      }
    }
    var textPushed = false;
    var textEdit = function (apply) {
      return function () {
        if (!textPushed) { pushHistory(); textPushed = true; }
        apply(); if (ctx.onChange) ctx.onChange(slides, sel); renderPreview();
        strip.querySelectorAll('.aps-chip b').forEach(function (b, i) { if (slides[i]) b.textContent = slides[i].title || ''; });
      };
    };
    titleIn.addEventListener('input', textEdit(function () { cur().title = titleIn.value; cur()._edited = true; }));
    bodyIn.addEventListener('input', textEdit(function () { applyBody(cur(), bodyIn.value); }));
    notesIn.addEventListener('input', textEdit(function () { cur().notes = notesIn.value; cur()._edited = true; }));
    [titleIn, bodyIn, notesIn].forEach(function (el) {
      el.addEventListener('change', function () { textPushed = false; render(); });
      el.addEventListener('blur', function () { textPushed = false; });
    });

    var shells = {}; WORKSPACE_GROUPS.forEach(function (g) { shells[g.id] = groupShell(g); shells[g.id].open = true; });
    shells.source.append(
      h('div', { class: 'small muted' }, L('محرر الشرائح — عدّل العنوان والنص، رتّب، كرّر، احذف، وكل تغيير يُطبق على الملف بلا إعادة توليد.',
        'Slide editor — edit title and body, reorder, duplicate, delete; every change applies to the file without regenerating.')),
      contentBar, strip,
      h('label', { class: 'small' }, L('العنوان', 'Title')), titleIn,
      h('label', { class: 'small' }, L('النص (سطر لكل نقطة)', 'Body (one line per point)')), bodyIn);
    shells.design.append(designBar, prev, warn);
    shells.preserve.append(sourceInfo, preserveBar,
      h('label', { class: 'small' }, L('ملاحظات المتحدث (تحمل إحالات المصدر داخل الملف)', 'Speaker notes (carry the source citations inside the file)')), notesIn);
    shells.advanced.append(advBar,
      h('details', null, h('summary', null, L('خط متقدم: شريحة/عنوان/نص، محاذاة، لون', 'Advanced type: slide/title/body, alignment, colour')), typoBox));
    WORKSPACE_GROUPS.forEach(function (g) { root.append(shells[g.id]); });
    render();
    return { refresh: render, getSlides: function () { return slides; }, getSel: function () { return sel; } };
  }

  window.ApexPptStudio = {
    version: '5.298', mountEditor: mountEditor, bodyOf: bodyOf, applyBody: applyBody,
    listDrafts: listDrafts, saveDraft: saveDraft, deleteDraft: deleteDraft,
    loadButtonPrefs: loadButtonPrefs, saveButtonPrefs: saveButtonPrefs,
    openButtonCustomizer: openButtonCustomizer, FONT_STEPS: FONT_STEPS,
    WORKSPACE_GROUPS: WORKSPACE_GROUPS, classifyWorkspaceNode: classifyWorkspaceNode,
    organizeWorkspace: organizeWorkspace, mountDeliveryStatus: mountDeliveryStatus
  };
})();
