(function() {
  "use strict";
  var KEY = "apex.v5237.progress";
  function lang() {
    return (document.documentElement.lang || "ar").indexOf("ar") === 0 ? "ar" : "en";
  }
  function L(ar, en) {
    return lang() === "ar" ? ar : en;
  }
  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch (e) {
      return {};
    }
  }
  function save(patch) {
    var v = Object.assign(load(), patch);
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (e) {
    }
    if (window.__apexAutosave) window.__apexAutosave("v5237");
    return v;
  }
  function el(tag, cls, text) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (text != null) d.textContent = text;
    return d;
  }
  function btn(text, fn, cls) {
    var b = el("button", cls || "an-chip", text);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s || "").toLowerCase().replace(/[ً-ٰٟ]/g, "").replace(/[إأآ]/g, "\u0627").replace(/ة/g, "\u0647").replace(/ى/g, "\u064A").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(/[^a-z0-9\u0600-\u06ff ]/g, " ").replace(/\s+/g, " ").trim();
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function download(name, text, type) {
    var a = el("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain;charset=utf-8" }));
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 800);
  }
  var sheet = null, timer = 0;
  function closeSheet() {
    clearInterval(timer);
    timer = 0;
    if (window.speechSynthesis) speechSynthesis.cancel();
    var card = document.querySelector(".an-card");
    if (card) card.style.visibility = "";
    if (sheet) {
      sheet.remove();
      sheet = null;
    }
  }
  function openSheet(title, tag) {
    closeSheet();
    var root = document.querySelector(".an-root") || document.body;
    sheet = el("section", "apex235-sheet apex237-sheet");
    sheet.setAttribute("role", "region");
    sheet.setAttribute("aria-label", title);
    if (tag) sheet.dataset.apex237 = tag;
    var head = el("div", "apex235-head");
    head.append(el("b", null, title), btn(L("\u2715 \u0625\u063A\u0644\u0627\u0642", "\u2715 Close"), closeSheet));
    var body = el("div", "apex235-body");
    sheet.append(head, body);
    root.append(sheet);
    return body;
  }
  function jump(sys, pack, re) {
    var A = window.__anatomy;
    if (!A) return Promise.resolve(false);
    var find = function() {
      var cur = window.__anatomy;
      if (!cur) return false;
      var p = cur.parts.find(function(x) {
        return re.test(x.en || "");
      });
      if (p) {
        cur.choose(p.i, true);
        return true;
      }
      return false;
    };
    if (find()) return Promise.resolve(true);
    try {
      A.openSystem(sys, pack);
    } catch (e) {
      return Promise.resolve(false);
    }
    return new Promise(function(res) {
      var t0 = Date.now();
      var iv = setInterval(function() {
        if (find() || Date.now() - t0 > 9e3) {
          clearInterval(iv);
          res(true);
        }
      }, 350);
    });
  }
  function quizSheet(title, tag, questions, saveKey, introAr, introEn) {
    var qs = shuffle(questions), i = 0, score = 0, byTopic = {}, t0 = Date.now();
    var body = openSheet(title, tag);
    function render() {
      body.textContent = "";
      if (i >= qs.length) {
        var mins = Math.max(1, Math.round((Date.now() - t0) / 1e3));
        var prev = load();
        var patch = {};
        patch[saveKey + "Best"] = Math.max(prev[saveKey + "Best"] || 0, score);
        patch[saveKey + "Last"] = score + "/" + qs.length;
        patch[saveKey + "At"] = (/* @__PURE__ */ new Date()).toISOString();
        save(patch);
        body.append(
          el("h3", null, L("\u0627\u0644\u0646\u062A\u064A\u062C\u0629: ", "Score: ") + score + "/" + qs.length + " \xB7 " + mins + L(" \u062B\u0627\u0646\u064A\u0629", "s")),
          el("p", null, L("\u0623\u0641\u0636\u0644 \u0646\u062A\u064A\u062C\u0629 \u0645\u062D\u0641\u0648\u0638\u0629: ", "Saved best: ") + patch[saveKey + "Best"] + "/" + qs.length)
        );
        Object.keys(byTopic).forEach(function(k) {
          body.append(el("p", "small", k + ": " + byTopic[k].ok + "/" + byTopic[k].n));
        });
        var row = el("div", "an-act");
        row.append(
          btn(L("\u0625\u0639\u0627\u062F\u0629 \u0628\u062E\u0644\u0637 \u062C\u062F\u064A\u062F", "Retry reshuffled"), function() {
            quizSheet(title, tag, questions, saveKey, introAr, introEn);
          }, "pri"),
          btn(L("\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0644\u0627\u062C", "Treatment menu"), menu)
        );
        body.append(row);
        return;
      }
      var q = qs[i];
      body.append(
        el("div", "apex235-stage", L("\u0633\u0624\u0627\u0644 ", "Question ") + (i + 1) + "/" + qs.length + " \xB7 " + (q.topic || "")),
        el("h3", null, L(q.qAr, q.qEn))
      );
      if (i === 0 && introAr) body.append(el("p", "small muted", L(introAr, introEn)));
      var out = el("div", "small");
      var row = el("div", "an-act apex237-opts");
      shuffle(q.opts.map(function(o, k) {
        return { o, k };
      })).forEach(function(x) {
        row.append(btn(L(x.o[0], x.o[1]), function() {
          var ok = x.k === q.ok;
          if (ok) score++;
          var tp = q.topic || "\u2014";
          byTopic[tp] = byTopic[tp] || { ok: 0, n: 0 };
          byTopic[tp].n++;
          if (ok) byTopic[tp].ok++;
          out.textContent = (ok ? "\u2705 " : "\u274C ") + L(q.whyAr, q.whyEn);
          row.querySelectorAll("button").forEach(function(b) {
            b.disabled = true;
          });
          this.classList.add(ok ? "pri" : "apex237-wrong");
          nav.hidden = false;
        }));
      });
      var nav = el("div", "an-act apex235-nav");
      nav.hidden = true;
      nav.append(btn(i + 1 === qs.length ? L("\u0627\u0644\u0646\u062A\u064A\u062C\u0629", "Result") : L("\u0627\u0644\u062A\u0627\u0644\u064A", "Next"), function() {
        i++;
        render();
      }, "pri"));
      body.append(row, out, nav);
    }
    render();
  }
  function Q(topic, qAr, qEn, opts, ok, whyAr, whyEn) {
    return { topic, qAr, qEn, opts, ok, whyAr, whyEn };
  }
  var WEAK_Q = [
    Q(
      "Lymph",
      "\u0644\u0645\u0641 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A \u0627\u0644\u0623\u064A\u0645\u0646 \u064A\u0635\u0628 \u0623\u062E\u064A\u0631\u064B\u0627 \u0641\u064A\u061F",
      "Right lower-limb lymph finally drains to?",
      [["\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629", "Thoracic duct"], ["\u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0644\u0645\u0641\u064A\u0629 \u0627\u0644\u064A\u0645\u064A\u0646\u064A\u0629", "Right lymphatic duct"], ["\u0627\u0644\u0648\u0631\u064A\u062F \u0627\u0644\u0628\u0627\u0628\u064A", "Portal vein"]],
      0,
      "\u0627\u0644\u062A\u0642\u0633\u064A\u0645 \u0628\u0627\u0644\u0631\u0628\u0639 \u0627\u0644\u0639\u0644\u0648\u064A \u0641\u0642\u0637\u061B \u0643\u0644 \u0645\u0627 \u062A\u062D\u062A \u0627\u0644\u062D\u062C\u0627\u0628 + \u0627\u0644\u0623\u064A\u0633\u0631 \u0627\u0644\u0639\u0644\u0648\u064A \u0625\u0644\u0649 \u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629.",
      "The split is upper-quadrant only; everything below the diaphragm + left upper goes to the thoracic duct."
    ),
    Q(
      "Lymph",
      "\u0639\u0642\u062F\u0629 \u0641\u064A\u0631\u0634\u0648 (\u0641\u0648\u0642 \u0627\u0644\u062A\u0631\u0642\u0648\u0629 \u0627\u0644\u064A\u0633\u0631\u0649) \u062A\u0646\u0630\u0631 \u063A\u0627\u0644\u0628\u064B\u0627 \u0628\u0640\u061F",
      "Virchow node (left supraclavicular) often signals?",
      [["\u0627\u0644\u062A\u0647\u0627\u0628 \u0644\u0648\u0632\u062A\u064A\u0646", "Tonsillitis"], ["\u0633\u0631\u0637\u0627\u0646 \u0645\u0639\u062F\u0629 \u0645\u0646\u062A\u0634\u0631", "Metastatic gastric cancer"], ["\u0643\u0633\u0631 \u062A\u0631\u0642\u0648\u0629", "Clavicle fracture"]],
      1,
      "\u062A\u0635\u0631\u064A\u0641 \u0627\u0644\u0628\u0637\u0646 \u0639\u0628\u0631 \u0627\u0644\u0642\u0646\u0627\u0629 \u0627\u0644\u0635\u062F\u0631\u064A\u0629 \u064A\u0635\u0644 \u0644\u0644\u0645\u0644\u062A\u0642\u0649 \u0627\u0644\u0648\u0631\u064A\u062F\u064A \u0627\u0644\u0623\u064A\u0633\u0631 \u0642\u0631\u0628 \u0647\u0630\u0647 \u0627\u0644\u0639\u0642\u062F\u0629.",
      "Abdominal drainage via the thoracic duct reaches the left venous junction near this node."
    ),
    Q(
      "Lymph",
      "\u0633\u0631\u0637\u0627\u0646 \u0627\u0644\u062B\u062F\u064A \u064A\u0646\u062A\u0634\u0631 \u0644\u0645\u0641\u064A\u064B\u0627 \u0623\u0648\u0644\u064B\u0627 \u063A\u0627\u0644\u0628\u064B\u0627 \u0625\u0644\u0649\u061F",
      "Breast cancer spreads lymphatically first mainly to?",
      [["\u0627\u0644\u0639\u0642\u062F \u0627\u0644\u0623\u0631\u0628\u064A\u0629", "Inguinal nodes"], ["\u0627\u0644\u0639\u0642\u062F \u0627\u0644\u0625\u0628\u0637\u064A\u0629", "Axillary nodes"], ["\u0639\u0642\u062F \u0627\u0644\u0631\u0642\u0628\u0629 \u0627\u0644\u0639\u0645\u064A\u0642\u0629", "Deep cervical nodes"]],
      1,
      "\u0645\u0639\u0638\u0645 \u062A\u0635\u0631\u064A\u0641 \u0627\u0644\u062B\u062F\u064A \u0644\u0644\u0625\u0628\u0637\u061B \u0644\u0630\u0644\u0643 \u062A\u064F\u0641\u062D\u0635 \u0639\u0642\u062F\u0629 \u0627\u0644\u062D\u0627\u0631\u0633 \u0627\u0644\u0625\u0628\u0637\u064A\u0629.",
      "Most breast drainage is axillary; hence sentinel-node biopsy there."
    ),
    Q(
      "Lymph",
      "\u0628\u0639\u062F \u0627\u0633\u062A\u0626\u0635\u0627\u0644 \u0627\u0644\u0637\u062D\u0627\u0644 \u0623\u062E\u0637\u0631 \u0639\u062F\u0648\u0649\u061F",
      "After splenectomy, the feared infection type?",
      [["\u0641\u064A\u0631\u0648\u0633\u0627\u062A", "Viruses"], ["\u0628\u0643\u062A\u064A\u0631\u064A\u0627 \u0645\u063A\u0644\u0641\u0629 \u0643\u0627\u0644\u0645\u0643\u0648\u0631\u0627\u062A \u0627\u0644\u0631\u0626\u0648\u064A\u0629", "Encapsulated bacteria e.g. pneumococcus"], ["\u0641\u0637\u0631\u064A\u0627\u062A \u062C\u0644\u062F\u064A\u0629", "Skin fungi"]],
      1,
      "\u0627\u0644\u0637\u062D\u0627\u0644 \u064A\u0631\u0634\u062D \u0627\u0644\u0628\u0643\u062A\u064A\u0631\u064A\u0627 \u0627\u0644\u0645\u063A\u0644\u0641\u0629\u061B \u0627\u0644\u062A\u0637\u0639\u064A\u0645 \u0623\u0633\u0627\u0633\u064A \u0628\u0639\u062F \u0627\u0644\u0627\u0633\u062A\u0626\u0635\u0627\u0644.",
      "The spleen filters encapsulated bacteria; vaccination is essential after removal."
    ),
    Q(
      "Skin",
      "\u0623\u064A \u0637\u0628\u0642\u0629 \u062C\u0644\u062F\u064A\u0629 \u0628\u0644\u0627 \u0623\u0648\u0639\u064A\u0629 \u062F\u0645\u0648\u064A\u0629\u061F",
      "Which skin layer is avascular?",
      [["\u0627\u0644\u0623\u062F\u0645\u0629", "Dermis"], ["\u0627\u0644\u0628\u0634\u0631\u0629", "Epidermis"], ["\u062A\u062D\u062A \u0627\u0644\u062C\u0644\u062F", "Subcutaneous tissue"]],
      1,
      "\u0627\u0644\u0628\u0634\u0631\u0629 \u062A\u062A\u063A\u0630\u0649 \u0628\u0627\u0644\u0627\u0646\u062A\u0634\u0627\u0631 \u0645\u0646 \u0623\u0648\u0639\u064A\u0629 \u0627\u0644\u0623\u062F\u0645\u0629.",
      "Epidermis is fed by diffusion from dermal vessels."
    ),
    Q(
      "Skin",
      "\u0642\u0637\u0627\u0639 T10 \u0627\u0644\u062C\u0644\u062F\u064A \u0639\u0646\u062F\u061F",
      "The T10 dermatome is at?",
      [["\u0627\u0644\u062D\u0644\u0645\u0629", "Nipple"], ["\u0627\u0644\u0633\u0631\u0629", "Umbilicus"], ["\u0627\u0644\u0625\u0628\u0647\u0627\u0645", "Thumb"]],
      1,
      "T4 \u0627\u0644\u062D\u0644\u0645\u0629\u060C T10 \u0627\u0644\u0633\u0631\u0629\u060C C6 \u0627\u0644\u0625\u0628\u0647\u0627\u0645.",
      "T4 nipple, T10 umbilicus, C6 thumb."
    ),
    Q(
      "Skin",
      "\u0645\u0633\u062A\u0642\u0628\u0644 \u0627\u0644\u0627\u0647\u062A\u0632\u0627\u0632 \u0648\u0627\u0644\u0636\u063A\u0637 \u0627\u0644\u0639\u0645\u064A\u0642\u061F",
      "Receptor for vibration / deep pressure?",
      [["\u0645\u0627\u064A\u0633\u0646\u0631", "Meissner"], ["\u0628\u0627\u062A\u0634\u064A\u0646\u064A", "Pacinian"], ["\u0645\u064A\u0631\u0643\u0644", "Merkel"]],
      1,
      "\u0628\u0627\u062A\u0634\u064A\u0646\u064A \u0639\u0645\u064A\u0642 \u0644\u0644\u0627\u0647\u062A\u0632\u0627\u0632\u061B \u0645\u0627\u064A\u0633\u0646\u0631 \u0644\u0644\u0645\u0633 \u0627\u0644\u062E\u0641\u064A\u0641 \u0627\u0644\u0633\u0637\u062D\u064A.",
      "Pacinian is deep/vibration; Meissner is superficial light touch."
    ),
    Q(
      "Skin",
      "\u0623\u0644\u0645 \u0627\u0644\u0632\u0627\u0626\u062F\u0629 \u064A\u0628\u062F\u0623 \u062D\u0648\u0644 \u0627\u0644\u0633\u0631\u0629 \u0628\u0633\u0628\u0628 \u0627\u0644\u0642\u0637\u0627\u0639\u061F",
      "Appendicitis pain starts periumbilical due to dermatome?",
      [["T4", "T4"], ["T10", "T10"], ["L4", "L4"]],
      1,
      "\u0627\u0644\u0623\u0644\u064A\u0627\u0641 \u0627\u0644\u062D\u0634\u0648\u064A\u0629 \u0644\u0644\u0632\u0627\u0626\u062F\u0629 \u062A\u062F\u062E\u0644 \u0639\u0646\u062F T10 \u062A\u0642\u0631\u064A\u0628\u064B\u0627.",
      "Appendiceal visceral afferents enter around T10."
    ),
    Q(
      "Joints",
      "\u0627\u0644\u0631\u0628\u0627\u0637 \u0627\u0644\u0635\u0644\u064A\u0628\u064A \u0627\u0644\u0623\u0645\u0627\u0645\u064A ACL \u064A\u0645\u0646\u0639\u061F",
      "The ACL prevents?",
      [["\u0627\u0646\u0632\u0644\u0627\u0642 \u0627\u0644\u0638\u0646\u0628\u0648\u0628 \u0644\u0644\u0623\u0645\u0627\u0645", "Tibia sliding forward"], ["\u0627\u0646\u0632\u0644\u0627\u0642 \u0627\u0644\u0638\u0646\u0628\u0648\u0628 \u0644\u0644\u062E\u0644\u0641", "Tibia sliding backward"], ["\u062E\u0644\u0639 \u0627\u0644\u0631\u0636\u0641\u0629 \u0641\u0642\u0637", "Patellar dislocation only"]],
      0,
      "ACL \u0644\u0644\u0623\u0645\u0627\u0645\u060C PCL \u0644\u0644\u062E\u0644\u0641 \u2014 \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u062F\u0631\u062C \u0627\u0644\u0623\u0645\u0627\u0645\u064A \u064A\u0641\u062D\u0635 ACL.",
      "ACL forward, PCL backward \u2014 anterior drawer tests the ACL."
    ),
    Q(
      "Joints",
      "\u0627\u0644\u062B\u0644\u0627\u062B\u064A \u0627\u0644\u062A\u0639\u064A\u0633 \u0641\u064A \u0627\u0644\u0631\u0643\u0628\u0629\u061F",
      "The unhappy triad of the knee?",
      [["ACL + \u0647\u0644\u0627\u0644 \u0625\u0646\u0633\u064A + \u0631\u0628\u0627\u0637 \u062C\u0627\u0646\u0628\u064A \u0625\u0646\u0633\u064A", "ACL + medial meniscus + medial collateral"], ["PCL + \u0647\u0644\u0627\u0644 \u0648\u062D\u0634\u064A + \u0648\u062A\u0631 \u0631\u0636\u0641\u064A", "PCL + lateral meniscus + patellar tendon"], ["ACL + PCL + \u0647\u0644\u0627\u0644\u0627\u0646", "ACL + PCL + both menisci"]],
      0,
      "\u0636\u0631\u0628\u0629 \u0645\u0646 \u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0648\u062D\u0634\u064A \u062A\u0641\u062A\u062D \u0627\u0644\u062C\u0627\u0646\u0628 \u0627\u0644\u0625\u0646\u0633\u064A \u0641\u062A\u0635\u064A\u0628 \u0627\u0644\u062B\u0644\u0627\u062B\u0629.",
      "A lateral blow opens the medial side, injuring all three."
    ),
    Q(
      "Joints",
      "\u0645\u0641\u0635\u0644 \u0627\u0644\u0625\u0628\u0647\u0627\u0645 \u0627\u0644\u0631\u0633\u063A\u064A \u0627\u0644\u0645\u0634\u0637\u064A \u0646\u0648\u0639\u0647\u061F",
      "The thumb carpometacarpal joint is?",
      [["\u0631\u0632\u064A", "Hinge"], ["\u0633\u0631\u062C\u064A", "Saddle"], ["\u0645\u062D\u0648\u0631\u064A", "Pivot"]],
      1,
      "\u0627\u0644\u0633\u0631\u062C\u064A \u064A\u0633\u0645\u062D \u0628\u0627\u0644\u0645\u0642\u0627\u0628\u0644\u0629 (opposition) \u0627\u0644\u0645\u0645\u064A\u0632\u0629 \u0644\u0644\u0625\u0628\u0647\u0627\u0645.",
      "Saddle shape allows thumb opposition."
    ),
    Q(
      "Joints",
      "\u0627\u0644\u062F\u0648\u0631\u0627\u0646 \u062D\u0648\u0644 \u0627\u0644\u0623\u0637\u0644\u0633 \u0648\u0627\u0644\u0645\u062D\u0648\u0631 (\u0647\u0632 \u0627\u0644\u0631\u0623\u0633 \xAB\u0644\u0627\xBB) \u0645\u0641\u0635\u0644\u061F",
      "Head rotation \u201Cno\u201D at atlanto-axial joint is?",
      [["\u0645\u062D\u0648\u0631\u064A", "Pivot"], ["\u0643\u0631\u0648\u064A", "Ball-and-socket"], ["\u0645\u0633\u0637\u062D", "Plane"]],
      0,
      "\u0627\u0644\u0646\u0627\u062A\u0626 \u0627\u0644\u0633\u0646\u064A \u0644\u0644\u0645\u062D\u0648\u0631 \u064A\u062F\u0648\u0631 \u062F\u0627\u062E\u0644 \u062D\u0644\u0642\u0629 \u0627\u0644\u0623\u0637\u0644\u0633.",
      "The dens of the axis rotates inside the atlas ring."
    )
  ];
  function weakTrainer() {
    quizSheet(
      L("\u{1F33F} \u0645\u062F\u0631\u0628 \u0627\u0644\u0644\u0645\u0641\u064A/\u0627\u0644\u062C\u0644\u062F/\u0627\u0644\u0645\u0641\u0627\u0635\u0644", "\u{1F33F} Lymph/skin/joints trainer"),
      "weak",
      WEAK_Q,
      "weak",
      "\u062D\u062F \u0645\u0639\u0644\u0646: \u0644\u0645\u0641\u064A/\u062C\u0644\u062F 3+3 \u0639\u0646\u0627\u0635\u0631 \u062B\u0644\u0627\u062B\u064A\u0629 \u0641\u0642\u0637 \u2014 \u0627\u0644\u062A\u062F\u0631\u064A\u0628 \u0647\u0646\u0627 \u0646\u0635\u064A \u062A\u0641\u0627\u0639\u0644\u064A\u060C \u0648\u0627\u0644\u0645\u062D\u0637\u0627\u062A \u0641\u064A \u0632\u0631 \xAB\u0644\u0645\u0641\u064A/\u062C\u0644\u062F/\u0645\u0641\u0627\u0635\u0644\xBB.",
      "Declared limit: lymph/skin are 3+3 3D elements only \u2014 this is interactive text training; stations are under Lymph/skin/joints."
    );
  }
  var ROOTS = [
    ["cardio-", "\u0642\u0644\u0628", "heart"],
    ["hepato-", "\u0643\u0628\u062F", "liver"],
    ["nephro-", "\u0643\u0644\u064A\u0629", "kidney"],
    ["neuro-", "\u0639\u0635\u0628", "nerve"],
    ["osteo-", "\u0639\u0638\u0645", "bone"],
    ["myo-", "\u0639\u0636\u0644\u0629", "muscle"],
    ["arthro-", "\u0645\u0641\u0635\u0644", "joint"],
    ["dermato-", "\u062C\u0644\u062F", "skin"],
    ["hemato-", "\u062F\u0645", "blood"],
    ["gastro-", "\u0645\u0639\u062F\u0629", "stomach"],
    ["entero-", "\u0623\u0645\u0639\u0627\u0621", "intestine"],
    ["pneumo-", "\u0631\u0626\u0629/\u0647\u0648\u0627\u0621", "lung/air"],
    ["angio-", "\u0648\u0639\u0627\u0621", "vessel"],
    ["cephalo-", "\u0631\u0623\u0633", "head"],
    ["ophthalmo-", "\u0639\u064A\u0646", "eye"],
    ["-itis", "\u0627\u0644\u062A\u0647\u0627\u0628", "inflammation"],
    ["-ectomy", "\u0627\u0633\u062A\u0626\u0635\u0627\u0644", "removal"],
    ["-otomy", "\u0634\u0642 \u062C\u0631\u0627\u062D\u064A", "surgical incision"],
    ["-algia", "\u0623\u0644\u0645", "pain"],
    ["-pathy", "\u0627\u0639\u062A\u0644\u0627\u0644/\u0645\u0631\u0636", "disease"],
    ["-megaly", "\u062A\u0636\u062E\u0645", "enlargement"],
    ["-penia", "\u0646\u0642\u0635", "deficiency"],
    ["-emia", "\u0641\u064A \u0627\u0644\u062F\u0645", "in the blood"],
    ["hyper-", "\u0641\u0631\u0637/\u0632\u0627\u0626\u062F", "excess"],
    ["hypo-", "\u0646\u0642\u0635/\u062A\u062D\u062A", "low/under"],
    ["brady-", "\u0628\u0637\u064A\u0621", "slow"],
    ["tachy-", "\u0633\u0631\u064A\u0639", "fast"],
    ["dys-", "\u0639\u0633\u0631/\u062E\u0644\u0644", "difficult/abnormal"],
    ["a-/an-", "\u063A\u064A\u0627\u0628", "absence"],
    ["peri-", "\u062D\u0648\u0644", "around"],
    ["endo-", "\u062F\u0627\u062E\u0644", "inside"],
    ["epi-", "\u0641\u0648\u0642", "upon"],
    ["sub-", "\u062A\u062D\u062A", "below"]
  ];
  function terms() {
    var body = openSheet(L("\u{1F524} \u0641\u0643\u0651\u0643 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "\u{1F524} Terminology decoder"), "terms");
    body.append(el("p", "small", L(
      "\u0627\u0628\u062D\u062B \u0641\u064A " + ROOTS.length + " \u062C\u0630\u0631\u064B\u0627/\u0644\u0627\u062D\u0642\u0629\u060C \u0623\u0648 \u0627\u062E\u062A\u0628\u0631 \u0646\u0641\u0633\u0643: \u0627\u0644\u0645\u0635\u0637\u0644\u062D \u064A\u0635\u0628\u062D \u0633\u0647\u0644\u064B\u0627 \u062D\u064A\u0646 \u062A\u0641\u0643\u0643\u0647.",
      "Search " + ROOTS.length + " roots/affixes, or test yourself: terms get easy once decoded."
    )));
    var inp = el("input", "apex237-input");
    inp.type = "search";
    inp.placeholder = L("\u0627\u0628\u062D\u062B: cardio\u060C \u0627\u0644\u062A\u0647\u0627\u0628\u060C \u0642\u0644\u0628\u2026", "Search: cardio, inflammation, heart\u2026");
    inp.setAttribute("aria-label", inp.placeholder);
    var list = el("div", "apex237-list");
    function draw() {
      var q = norm(inp.value);
      list.textContent = "";
      ROOTS.filter(function(r) {
        return !q || norm(r[0] + " " + r[1] + " " + r[2]).indexOf(q) >= 0;
      }).forEach(function(r) {
        var row2 = el("div", "apex237-row");
        row2.append(
          el("b", null, r[0]),
          el("span", null, L(r[1], r[2])),
          btn("\u{1F50A}", function() {
            speak(r[0].replace(/[-/]/g, " "), "en");
          })
        );
        list.append(row2);
      });
      if (!list.children.length) list.append(el("p", "small muted", L("\u0644\u0627 \u0646\u062A\u064A\u062C\u0629 \u2014 \u062C\u0631\u0651\u0628 \u062C\u0632\u0621\u064B\u0627 \u0645\u0646 \u0627\u0644\u0643\u0644\u0645\u0629.", "No match \u2014 try part of the word.")));
    }
    inp.addEventListener("input", draw);
    draw();
    var row = el("div", "an-act");
    row.append(btn(L("\u{1F3AF} \u0627\u062E\u062A\u0628\u0627\u0631 \u0641\u0643 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "\u{1F3AF} Decoder quiz"), function() {
      var qs = shuffle(ROOTS).slice(0, 10).map(function(r) {
        var others = shuffle(ROOTS.filter(function(x) {
          return x !== r;
        })).slice(0, 2);
        return Q(
          "Terms",
          "\u0645\u0627\u0630\u0627 \u064A\u0639\u0646\u064A \xAB" + r[0] + "\xBB\u061F",
          "What does \u201C" + r[0] + "\u201D mean?",
          [[r[1], r[2]], [others[0][1], others[0][2]], [others[1][1], others[1][2]]],
          0,
          r[0] + " = " + r[1] + " (" + r[2] + "). \u0645\u062B\u0627\u0644: \u0641\u0643\u0651\u0643 \u0623\u064A \u0645\u0635\u0637\u0644\u062D \u062C\u062F\u064A\u062F \u0628\u0647\u0630\u0647 \u0627\u0644\u0637\u0631\u064A\u0642\u0629.",
          r[0] + " = " + r[2] + ". Decode any new term this way."
        );
      });
      quizSheet(L("\u{1F524} \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "\u{1F524} Terminology quiz"), "terms-quiz", qs, "terms");
    }, "pri"), btn(L("\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0644\u0627\u062C", "Treatment menu"), menu));
    body.append(inp, list, row);
  }
  function speak(text, code, rate, pitch) {
    if (!window.speechSynthesis) return false;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = code === "en" ? "en-US" : "ar-SA";
    u.rate = rate || 0.95;
    u.pitch = pitch || 1;
    speechSynthesis.speak(u);
    return true;
  }
  var JOINTS = [
    {
      id: "knee",
      ar: "\u0627\u0644\u0631\u0643\u0628\u0629",
      en: "Knee",
      typeAr: "\u0631\u0632\u064A \u0645\u0639\u062F\u0644 (\u0644\u0642\u0645\u064A)",
      typeEn: "Modified hinge (condyloid)",
      moveAr: "\u062B\u0646\u064A/\u0628\u0633\u0637 \u0623\u0633\u0627\u0633\u064B\u0627 + \u062F\u0648\u0631\u0627\u0646 \u0642\u0644\u064A\u0644 \u0639\u0646\u062F \u0627\u0644\u062B\u0646\u064A",
      moveEn: "Flexion/extension mainly + slight rotation when flexed",
      stabAr: "ACL/PCL + \u062C\u0627\u0646\u0628\u064A\u0627\u0646 + \u0647\u0644\u0627\u0644\u0627\u0646",
      stabEn: "ACL/PCL + collaterals + menisci",
      re: /anterior cruciate ligament/i,
      sys: "lower-exact",
      pack: "lower-exact"
    },
    {
      id: "shoulder",
      ar: "\u0627\u0644\u0643\u062A\u0641",
      en: "Shoulder",
      typeAr: "\u0643\u0631\u0648\u064A",
      typeEn: "Ball-and-socket",
      moveAr: "\u0643\u0644 \u0627\u0644\u0627\u062A\u062C\u0627\u0647\u0627\u062A \u2014 \u0627\u0644\u0623\u0643\u062B\u0631 \u062D\u0631\u0643\u0629",
      moveEn: "All directions \u2014 most mobile",
      stabAr: "\u0643\u0641\u0629 \u0645\u062F\u0648\u0631\u0629 \u0639\u0636\u0644\u064A\u0629\u061B \u062A\u062C\u0648\u064A\u0641 \u0636\u062D\u0644 = \u062E\u0644\u0639 \u0623\u0643\u062B\u0631",
      stabEn: "Rotator cuff; shallow socket = dislocates most",
      re: /humerus/i,
      sys: "skeleton",
      pack: "upper"
    },
    {
      id: "hip",
      ar: "\u0627\u0644\u0648\u0631\u0643",
      en: "Hip",
      typeAr: "\u0643\u0631\u0648\u064A \u0639\u0645\u064A\u0642",
      typeEn: "Deep ball-and-socket",
      moveAr: "\u0643\u0644 \u0627\u0644\u0627\u062A\u062C\u0627\u0647\u0627\u062A \u0628\u0645\u062F\u0649 \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u0643\u062A\u0641",
      moveEn: "All directions, less range than shoulder",
      stabAr: "\u062A\u062C\u0648\u064A\u0641 \u0639\u0645\u064A\u0642 + \u0643\u0628\u0633\u0648\u0644\u0629 \u0648\u0623\u0631\u0628\u0637\u0629 \u0642\u0648\u064A\u0629 = \u062B\u0628\u0627\u062A",
      stabEn: "Deep socket + strong capsule/ligaments = stable",
      re: /femur/i,
      sys: "skeleton",
      pack: "lower"
    },
    {
      id: "elbow",
      ar: "\u0627\u0644\u0645\u0631\u0641\u0642",
      en: "Elbow",
      typeAr: "\u0631\u0632\u064A",
      typeEn: "Hinge",
      moveAr: "\u062B\u0646\u064A/\u0628\u0633\u0637\u061B \u0627\u0644\u0643\u0628/\u0627\u0644\u0627\u0633\u062A\u0644\u0642\u0627\u0621 \u0645\u0646 \u0627\u0644\u0645\u0641\u0635\u0644 \u0627\u0644\u0643\u0639\u0628\u0631\u064A \u0627\u0644\u0632\u0646\u062F\u064A",
      moveEn: "Flexion/extension; pronation/supination is radio-ulnar",
      stabAr: "\u0631\u0628\u0627\u0637\u0627\u0646 \u062C\u0627\u0646\u0628\u064A\u0627\u0646 + \u0634\u0643\u0644 \u0627\u0644\u0639\u0638\u0645",
      stabEn: "Two collateral ligaments + bony shape",
      re: /ulna|radius/i,
      sys: "skeleton",
      pack: "upper"
    },
    {
      id: "ankle",
      ar: "\u0627\u0644\u0643\u0627\u062D\u0644",
      en: "Ankle",
      typeAr: "\u0631\u0632\u064A",
      typeEn: "Hinge",
      moveAr: "\u062B\u0646\u064A \u0638\u0647\u0631\u064A/\u0623\u062E\u0645\u0635\u064A\u061B \u0627\u0644\u0627\u0646\u0642\u0644\u0627\u0628 \u0645\u0646 \u062A\u062D\u062A \u0627\u0644\u0643\u0627\u062D\u0644",
      moveEn: "Dorsi/plantarflexion; inversion is subtalar",
      stabAr: "\u0631\u0628\u0627\u0637 \u062F\u0644\u062A\u064A \u0625\u0646\u0633\u064A \u0642\u0648\u064A\u061B \u0627\u0644\u0648\u062D\u0634\u064A \u0623\u0636\u0639\u0641 = \u0627\u0644\u062A\u0648\u0627\u0621 \u0648\u062D\u0634\u064A \u0634\u0627\u0626\u0639",
      stabEn: "Strong medial deltoid; weaker lateral = common lateral sprain",
      re: /talus|calcaneus/i,
      sys: "lower-exact",
      pack: "lower-exact"
    },
    {
      id: "thumb",
      ar: "\u0625\u0628\u0647\u0627\u0645 \u0627\u0644\u064A\u062F",
      en: "Thumb base",
      typeAr: "\u0633\u0631\u062C\u064A",
      typeEn: "Saddle",
      moveAr: "\u0645\u0642\u0627\u0628\u0644\u0629 + \u062B\u0646\u064A/\u0628\u0633\u0637 \u0648\u0625\u0628\u0639\u0627\u062F/\u062A\u0642\u0631\u064A\u0628",
      moveEn: "Opposition + flexion/extension, ab/adduction",
      stabAr: "\u0623\u0631\u0628\u0637\u0629 \u0635\u063A\u064A\u0631\u0629\u061B \u062E\u0634\u0648\u0646\u0629 \u0647\u0630\u0627 \u0627\u0644\u0645\u0641\u0635\u0644 \u0634\u0627\u0626\u0639\u0629",
      stabEn: "Small ligaments; osteoarthritis here is common",
      re: /first metacarpal|metacarpal.*1|thumb/i,
      sys: "skeleton",
      pack: "upper"
    }
  ];
  function jointsLab() {
    var body = openSheet(L("\u{1F9B4} \u0645\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u0627\u0635\u0644", "\u{1F9B4} Joints lab"), "joints");
    var out = el("div");
    function show(j) {
      out.textContent = "";
      out.append(
        el("h3", null, j.en + " \u2014 " + j.typeEn),
        el("p", null, L("\u0627\u0644\u062D\u0631\u0643\u0627\u062A: ", "Movements: ") + L(j.moveAr, j.moveEn)),
        el("p", null, L("\u0627\u0644\u062B\u0628\u0627\u062A: ", "Stability: ") + L(j.stabAr, j.stabEn)),
        el("p", "small muted", L(
          "\u062D\u062F \u0645\u0639\u0644\u0646: \u0642\u0633\u0645 \u0627\u0644\u0645\u0641\u0627\u0635\u0644 \u0627\u0644\u0639\u0627\u0645 35 \u0639\u0646\u0635\u0631\u064B\u0627\u061B \u0623\u0631\u0628\u0637\u0629 \u0627\u0644\u0631\u0643\u0628\u0629 \u062D\u0642\u064A\u0642\u064A\u0629 \u0641\u064A \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u062F\u0642\u064A\u0642\u060C \u0648\u0643\u062A\u0641/\u0648\u0631\u0643 \u0628\u0644\u0627 \u0623\u0631\u0628\u0637\u0629 \u0645\u0641\u0635\u0644\u0629 \u0641\u064A \u0627\u0644\u0645\u0635\u062F\u0631.",
          "Declared limit: general joints = 35 elements; knee ligaments are real in Lower-exact, shoulder/hip ligaments are not detailed in the source."
        ))
      );
      jump(j.sys, j.pack, j.re);
    }
    var row = el("div", "an-act");
    JOINTS.forEach(function(j) {
      row.append(btn(j.en, function() {
        show(j);
        save({ joint: j.id });
      }));
    });
    var nav = el("div", "an-act");
    nav.append(btn(L("\u{1F3AF} \u0627\u062E\u062A\u0628\u0627\u0631 \u0645\u0641\u0627\u0635\u0644", "\u{1F3AF} Joints quiz"), function() {
      quizSheet(
        L("\u{1F9B4} \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0645\u0641\u0627\u0635\u0644", "\u{1F9B4} Joints quiz"),
        "joints-quiz",
        WEAK_Q.filter(function(q) {
          return q.topic === "Joints";
        }),
        "joints"
      );
    }, "pri"), btn(L("\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0644\u0627\u062C", "Treatment menu"), menu));
    body.append(row, out, nav);
    show(JOINTS.filter(function(j) {
      return j.id === load().joint;
    })[0] || JOINTS[0]);
  }
  var EXAM_Q = WEAK_Q.concat([
    Q(
      "Female",
      "\u0627\u0644\u0625\u062E\u0635\u0627\u0628 \u064A\u062D\u062F\u062B \u063A\u0627\u0644\u0628\u064B\u0627 \u0641\u064A\u061F",
      "Fertilization usually occurs in?",
      [["\u0627\u0644\u0631\u062D\u0645", "Uterus"], ["\u0623\u0645\u0628\u0648\u0644\u0629 \u0627\u0644\u0623\u0646\u0628\u0648\u0628", "Ampulla of the tube"], ["\u0639\u0646\u0642 \u0627\u0644\u0631\u062D\u0645", "Cervix"]],
      1,
      "\u0627\u0644\u0623\u0645\u0628\u0648\u0644\u0629 \u0623\u0648\u0633\u0639 \u062C\u0632\u0621 \u0641\u064A \u0627\u0644\u0623\u0646\u0628\u0648\u0628 \u0648\u0645\u0643\u0627\u0646 \u0627\u0644\u0625\u062E\u0635\u0627\u0628 \u0627\u0644\u0645\u0639\u062A\u0627\u062F.",
      "The ampulla is the widest tubal part and usual fertilization site."
    ),
    Q(
      "Female",
      "\xAB\u0627\u0644\u0645\u0627\u0621 \u062A\u062D\u062A \u0627\u0644\u062C\u0633\u0631\xBB \u064A\u0639\u0646\u064A \u0627\u0644\u062D\u0627\u0644\u0628 \u064A\u0645\u0631\u061F",
      "\u201CWater under the bridge\u201D means the ureter passes?",
      [["\u0641\u0648\u0642 \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u062D\u0645\u064A", "Over the uterine artery"], ["\u062A\u062D\u062A \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u062D\u0645\u064A", "Under the uterine artery"], ["\u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062B\u0627\u0646\u0629", "Inside the bladder"]],
      1,
      "\u0627\u0644\u062D\u0627\u0644\u0628 \u062A\u062D\u062A \u0627\u0644\u0634\u0631\u064A\u0627\u0646 \u0627\u0644\u0631\u062D\u0645\u064A \u2014 \u0627\u062D\u0630\u0631\u0647 \u0641\u064A \u062C\u0631\u0627\u062D\u0629 \u0627\u0644\u062D\u0648\u0636.",
      "Ureter under uterine artery \u2014 protect it in pelvic surgery."
    ),
    Q(
      "Blood",
      "Hb \u0645\u0646\u062E\u0641\u0636 \u0648MCV 68 \u0648RDW \u0645\u0631\u062A\u0641\u0639\u061F",
      "Low Hb, MCV 68, RDW high?",
      [["\u0646\u0642\u0635 \u062D\u062F\u064A\u062F", "Iron deficiency"], ["\u0646\u0642\u0635 B12", "B12 deficiency"], ["\u0643\u062B\u0631\u0629 \u062D\u0645\u0631", "Polycythemia"]],
      0,
      "\u0635\u063A\u0631 \u0643\u0631\u064A\u0627\u062A + \u062A\u0641\u0627\u0648\u062A \u0623\u062D\u062C\u0627\u0645 = \u0646\u0642\u0635 \u062D\u062F\u064A\u062F \u0643\u0644\u0627\u0633\u064A\u0643\u064A\u064B\u0627.",
      "Microcytic + variable size = classic iron deficiency."
    ),
    Q(
      "Blood",
      "\u0646\u0632\u0641 \u0645\u0641\u0627\u0635\u0644 \u0639\u0645\u064A\u0642 \u0645\u062A\u0643\u0631\u0631 \u064A\u0634\u064A\u0631 \u0625\u0644\u0649\u061F",
      "Recurrent deep joint bleeding points to?",
      [["\u0646\u0642\u0635 \u0635\u0641\u0627\u0626\u062D", "Low platelets"], ["\u0646\u0642\u0635 \u0639\u0648\u0627\u0645\u0644 \u062A\u062C\u0644\u0637", "Clotting-factor deficiency"], ["\u0646\u0642\u0635 \u062D\u062F\u064A\u062F", "Iron deficiency"]],
      1,
      "\u0627\u0644\u0635\u0641\u0627\u0626\u062D \u062A\u0646\u0632\u0641 \u0633\u0637\u062D\u064A\u064B\u0627\u061B \u0627\u0644\u0639\u0648\u0627\u0645\u0644 \u062A\u0646\u0632\u0641 \u0639\u0645\u064A\u0642\u064B\u0627.",
      "Platelets bleed superficially; factors bleed deep."
    ),
    Q(
      "Terms",
      "\xABnephrectomy\xBB \u062A\u0639\u0646\u064A\u061F",
      "\u201CNephrectomy\u201D means?",
      [["\u0627\u0644\u062A\u0647\u0627\u0628 \u0643\u0644\u064A\u0629", "Kidney inflammation"], ["\u0627\u0633\u062A\u0626\u0635\u0627\u0644 \u0643\u0644\u064A\u0629", "Kidney removal"], ["\u0623\u0644\u0645 \u0643\u0644\u064A\u0629", "Kidney pain"]],
      1,
      "nephro- \u0643\u0644\u064A\u0629 + -ectomy \u0627\u0633\u062A\u0626\u0635\u0627\u0644.",
      "nephro- kidney + -ectomy removal."
    ),
    Q(
      "Terms",
      "\xABbradycardia\xBB \u062A\u0639\u0646\u064A\u061F",
      "\u201CBradycardia\u201D means?",
      [["\u0646\u0628\u0636 \u0633\u0631\u064A\u0639", "Fast pulse"], ["\u0646\u0628\u0636 \u0628\u0637\u064A\u0621", "Slow pulse"], ["\u063A\u064A\u0627\u0628 \u0627\u0644\u0646\u0628\u0636", "Absent pulse"]],
      1,
      "brady- \u0628\u0637\u064A\u0621 + cardio- \u0642\u0644\u0628.",
      "brady- slow + cardio- heart."
    ),
    Q(
      "Organs",
      "\u0627\u0644\u0639\u0627\u0645\u0644 \u0627\u0644\u062F\u0627\u062E\u0644\u064A \u0644\u0627\u0645\u062A\u0635\u0627\u0635 B12 \u064A\u064F\u0641\u0631\u0632 \u0645\u0646\u061F",
      "Intrinsic factor for B12 absorption comes from?",
      [["\u0627\u0644\u0645\u0639\u062F\u0629", "Stomach"], ["\u0627\u0644\u0643\u0628\u062F", "Liver"], ["\u0627\u0644\u0637\u062D\u0627\u0644", "Spleen"]],
      0,
      "\u0627\u0644\u062E\u0644\u0627\u064A\u0627 \u0627\u0644\u062C\u062F\u0627\u0631\u064A\u0629 \u0628\u0627\u0644\u0645\u0639\u062F\u0629\u061B \u0641\u0642\u062F\u0627\u0646\u0647 = \u0623\u0646\u064A\u0645\u064A\u0627 \u062E\u0628\u064A\u062B\u0629.",
      "Gastric parietal cells; loss = pernicious anemia."
    ),
    Q(
      "Organs",
      "\u0623\u0642\u0648\u0649 \u0633\u0637\u062D \u0627\u0646\u0643\u0633\u0627\u0631 \u0641\u064A \u0627\u0644\u0639\u064A\u0646\u061F",
      "Strongest refracting surface of the eye?",
      [["\u0627\u0644\u0639\u062F\u0633\u0629", "Lens"], ["\u0627\u0644\u0642\u0631\u0646\u064A\u0629", "Cornea"], ["\u0627\u0644\u0634\u0628\u0643\u064A\u0629", "Retina"]],
      1,
      "\u0627\u0644\u0642\u0631\u0646\u064A\u0629 \u0623\u0642\u0648\u0649 \u0627\u0646\u0643\u0633\u0627\u0631\u061B \u0627\u0644\u0639\u062F\u0633\u0629 \u0644\u0644\u0636\u0628\u0637 \u0627\u0644\u062F\u0642\u064A\u0642.",
      "Cornea refracts most; lens fine-tunes."
    )
  ]);
  function buildApp() {
    var body = openSheet(L("\u{1F6E0} \u0627\u0635\u0646\u0639 \u062A\u0637\u0628\u064A\u0642\u0643", "\u{1F6E0} Build your app"), "build");
    var p = load();
    var title = el("input", "apex237-input");
    title.value = p.appTitle || L("\u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0627\u0644\u062E\u0627\u0635 \u0628\u064A", "My anatomy quiz");
    title.setAttribute("aria-label", L("\u0627\u0633\u0645 \u0627\u0644\u062A\u0637\u0628\u064A\u0642", "App title"));
    var count = el("select", "apex237-input");
    count.setAttribute("aria-label", L("\u0639\u062F\u062F \u0627\u0644\u0623\u0633\u0626\u0644\u0629", "Question count"));
    [5, 10, 15, 20].forEach(function(n) {
      var o = el("option", null, String(n));
      o.value = String(n);
      count.append(o);
    });
    count.value = String(p.appCount || 10);
    var out = el("div", "small");
    function makeHtml() {
      var qs = shuffle(EXAM_Q).slice(0, Math.min(Number(count.value), EXAM_Q.length)).map(function(q) {
        return { q: L(q.qAr, q.qEn), opts: q.opts.map(function(o) {
          return L(o[0], o[1]);
        }), ok: q.ok, why: L(q.whyAr, q.whyEn) };
      });
      save({ appTitle: title.value, appCount: Number(count.value) });
      return '<!DOCTYPE html><html lang="' + lang() + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title.value) + "</title><style>body{font-family:system-ui;margin:16px;line-height:1.6}button{display:block;width:100%;min-height:48px;margin:8px 0;font-size:1rem}</style></head><body><h1>" + esc(title.value) + '</h1><div id="app"></div><script>var Q=' + JSON.stringify(qs).replace(/</g, "\\u003c") + ';var i=0,s=0;function r(){var a=document.getElementById("app");if(i>=Q.length){a.innerHTML="<h2>"+s+"/"+Q.length+"</h2>";return;}var q=Q[i];a.innerHTML="<p>"+(i+1)+"/"+Q.length+"</p><h2></h2>";a.querySelector("h2").textContent=q.q;q.opts.forEach(function(o,k){var b=document.createElement("button");b.textContent=o;b.onclick=function(){if(k===q.ok)s++;a.innerHTML="<p></p>";a.querySelector("p").textContent=(k===q.ok?"\u2705 ":"\u274C ")+q.why;var n=document.createElement("button");n.textContent="Next / \u0627\u0644\u062A\u0627\u0644\u064A";n.onclick=function(){i++;r();};a.append(n);};a.append(b);});}r();<\/script></body></html>';
    }
    var row = el("div", "an-act");
    row.append(btn(L("\u2B07 \u062A\u0646\u0632\u064A\u0644 \u062A\u0637\u0628\u064A\u0642\u064A (HTML \u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0646\u062A)", "\u2B07 Download my app (offline HTML)"), function() {
      download("my-apex-app.html", makeHtml(), "text/html;charset=utf-8");
      out.textContent = L(
        "\u2705 \u0646\u064F\u0632\u0651\u0644 \u062A\u0637\u0628\u064A\u0642\u0643: \u0645\u0644\u0641 HTML \u0648\u0627\u062D\u062F \u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0625\u0646\u062A\u0631\u0646\u062A\u060C \u0623\u0633\u0626\u0644\u062A\u0647 \u0645\u0646 \u0628\u0646\u0643 APEX \u0645\u0639 \u0634\u0631\u0648\u062D. \u0645\u0633\u0648\u062F\u062A\u0643 \u0645\u062D\u0641\u0648\u0638\u0629 \u0647\u0646\u0627 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627.",
        "\u2705 Downloaded: one offline HTML file, questions from the APEX bank with explanations. Your draft autosaves here."
      );
    }, "pri"), btn(L("\u{1F441} \u0645\u0639\u0627\u064A\u0646\u0629 \u0627\u0644\u0639\u062F\u062F", "\u{1F441} Preview count"), function() {
      out.textContent = L("\u0633\u064A\u062D\u062A\u0648\u064A \u0639\u0644\u0649 ", "Will contain ") + Math.min(Number(count.value), EXAM_Q.length) + L(" \u0633\u0624\u0627\u0644\u064B\u0627 \u0645\u062E\u0644\u0648\u0637\u064B\u0627 \u0645\u0646 \u0627\u0644\u0644\u0645\u0641\u064A/\u0627\u0644\u062C\u0644\u062F/\u0627\u0644\u0645\u0641\u0627\u0635\u0644/\u0627\u0644\u0623\u0646\u062B\u0649/\u0627\u0644\u062F\u0645/\u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A.", " shuffled questions: lymph/skin/joints/female/blood/terms.");
    }));
    body.append(
      el("p", "small", L("\u0627\u0633\u0645 \u062A\u0637\u0628\u064A\u0642\u0643", "Your app title")),
      title,
      el("p", "small", L("\u0639\u062F\u062F \u0627\u0644\u0623\u0633\u0626\u0644\u0629", "Questions")),
      count,
      row,
      out,
      el("p", "small muted", L("\u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u0645\u0646\u0632\u0651\u0644 \u0645\u0633\u062A\u0642\u0644 \u062A\u0645\u0627\u0645\u064B\u0627 \u0639\u0646 APEX \u0648\u0644\u0627 \u064A\u062C\u0645\u0639 \u0628\u064A\u0627\u0646\u0627\u062A.", "The downloaded app is fully standalone and collects no data."))
    );
  }
  function femaleCycle() {
    var body = openSheet(L("\u2640 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0634\u0647\u0631\u064A\u0629 \u062A\u0641\u0627\u0639\u0644\u064A\u064B\u0627", "\u2640 Menstrual cycle interactive"), "female");
    var day = el("input");
    day.type = "range";
    day.min = "1";
    day.max = "28";
    day.value = String(load().cycleDay || 14);
    day.setAttribute("aria-label", L("\u064A\u0648\u0645 \u0627\u0644\u062F\u0648\u0631\u0629", "Cycle day"));
    var out = el("div");
    function phase(d) {
      if (d <= 5) return [L("\u062D\u064A\u0636", "Menstruation"), L("\u0628\u0637\u0627\u0646\u0629 \u0627\u0644\u0631\u062D\u0645 \u062A\u0646\u0633\u0644\u062E\u061B \u0627\u0644\u0625\u0633\u062A\u0631\u0648\u062C\u064A\u0646 \u0648\u0627\u0644\u0628\u0631\u0648\u062C\u0633\u062A\u0631\u0648\u0646 \u0645\u0646\u062E\u0641\u0636\u0627\u0646.", "Endometrium sheds; estrogen and progesterone are low.")];
      if (d <= 13) return [L("\u0637\u0648\u0631 \u062C\u0631\u064A\u0628\u064A/\u062A\u0643\u0627\u062B\u0631\u064A", "Follicular/proliferative"), L("FSH \u064A\u0646\u0645\u0651\u064A \u062C\u0631\u064A\u0628\u064B\u0627\u061B \u0627\u0644\u0625\u0633\u062A\u0631\u0648\u062C\u064A\u0646 \u064A\u0628\u0646\u064A \u0627\u0644\u0628\u0637\u0627\u0646\u0629 \u0648\u064A\u062B\u062E\u0651\u0646\u0647\u0627.", "FSH grows a follicle; estrogen rebuilds and thickens the endometrium.")];
      if (d === 14) return [L("\u0625\u0628\u0627\u0636\u0629", "Ovulation"), L("\u0630\u0631\u0648\u0629 LH \u062A\u0637\u0644\u0642 \u0627\u0644\u0628\u0648\u064A\u0636\u0629 \u0645\u0646 \u0627\u0644\u0645\u0628\u064A\u0636 \u0625\u0644\u0649 \u0627\u0644\u0623\u0646\u0628\u0648\u0628.", "The LH surge releases the oocyte from ovary to tube.")];
      return [L("\u0637\u0648\u0631 \u0623\u0635\u0641\u0631\u064A/\u0625\u0641\u0631\u0627\u0632\u064A", "Luteal/secretory"), L("\u0627\u0644\u062C\u0633\u0645 \u0627\u0644\u0623\u0635\u0641\u0631 \u064A\u0641\u0631\u0632 \u0627\u0644\u0628\u0631\u0648\u062C\u0633\u062A\u0631\u0648\u0646\u061B \u0627\u0644\u0628\u0637\u0627\u0646\u0629 \u062A\u0633\u062A\u0639\u062F \u0644\u0644\u0627\u0646\u063A\u0631\u0627\u0633\u060C \u0648\u0628\u0644\u0627 \u062D\u0645\u0644 \u062A\u0636\u0645\u0631 \u0648\u062A\u0628\u062F\u0623 \u062F\u0648\u0631\u0629 \u062C\u062F\u064A\u062F\u0629.", "Corpus luteum secretes progesterone; endometrium prepares for implantation, without pregnancy it breaks down.")];
    }
    function draw() {
      var d = Number(day.value), ph = phase(d);
      out.textContent = "";
      out.append(el("h3", null, L("\u0627\u0644\u064A\u0648\u0645 ", "Day ") + d + "/28 \u2014 " + ph[0]), el("p", null, ph[1]));
      save({ cycleDay: d });
    }
    day.oninput = draw;
    draw();
    var row = el("div", "an-act");
    row.append(btn(L("\u{1F3AF} \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0623\u0646\u062B\u0649", "\u{1F3AF} Female quiz"), function() {
      quizSheet(
        L("\u2640 \u0627\u062E\u062A\u0628\u0627\u0631 \u0627\u0644\u0623\u0646\u062B\u0649", "\u2640 Female quiz"),
        "female-quiz",
        EXAM_Q.filter(function(q) {
          return q.topic === "Female";
        }),
        "female"
      );
    }));
    body.append(
      day,
      out,
      row,
      el("p", "small muted", L(
        "\u062F\u0648\u0631\u0629 28 \u064A\u0648\u0645\u064B\u0627 \u0646\u0645\u0648\u0630\u062C \u062A\u0639\u0644\u064A\u0645\u064A\u061B \u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0637\u0628\u064A\u0639\u064A \u0623\u0648\u0633\u0639.",
        "28-day cycle is a teaching model; normal range is wider."
      ))
    );
  }
  function bloodCalc() {
    var body = openSheet(L("\u{1FA78} \u062D\u0627\u0633\u0628\u0629 \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645 \u0648\u0627\u0644\u062A\u0648\u0627\u0641\u0642", "\u{1FA78} Blood components & compatibility"), "blood");
    function num(label, val) {
      var wrap = el("label", "apex237-field", label);
      var inp = el("input", "apex237-input");
      inp.type = "number";
      inp.value = String(val);
      inp.min = "0";
      wrap.append(inp);
      body.append(wrap);
      return inp;
    }
    var wbc = num("WBC \xD710\u2079/L", 7), neu = num(L("\u0639\u062F\u0644\u0627\u062A %", "Neutrophils %"), 60), lym = num(L("\u0644\u0645\u0641\u0627\u0648\u064A\u0627\u062A %", "Lymphocytes %"), 30), eos = num(L("\u062D\u0645\u0636\u0627\u062A %", "Eosinophils %"), 3);
    var out = el("div", "small");
    function calc() {
      var w = Number(wbc.value) || 0;
      var abs = function(p) {
        return (w * (Number(p.value) || 0) / 100).toFixed(2);
      };
      var flags = [];
      if (w > 11) flags.push(L("\u0643\u062B\u0631\u0629 \u0628\u064A\u0636\u0627\u0621: \u0639\u062F\u0644\u0627\u062A \u0645\u0631\u062A\u0641\u0639\u0629 = \u0628\u0643\u062A\u064A\u0631\u064A \u063A\u0627\u0644\u0628\u064B\u0627\u060C \u0644\u0645\u0641\u0627\u0648\u064A\u0627\u062A = \u0641\u064A\u0631\u0648\u0633\u064A.", "Leukocytosis: neutrophils = usually bacterial, lymphocytes = viral."));
      if (w < 4 && w > 0) flags.push(L("\u0642\u0644\u0629 \u0628\u064A\u0636\u0627\u0621: \u0631\u0627\u062C\u0639 \u0627\u0644\u0623\u062F\u0648\u064A\u0629 \u0648\u0627\u0644\u0639\u062F\u0648\u0649 \u0648\u0646\u062E\u0627\u0639 \u0627\u0644\u0639\u0638\u0645.", "Leukopenia: review drugs, infection, marrow."));
      if (Number(eos.value) > 5) flags.push(L("\u062D\u0645\u0636\u0627\u062A \u0645\u0631\u062A\u0641\u0639\u0629: \u062D\u0633\u0627\u0633\u064A\u0629/\u0637\u0641\u064A\u0644\u064A\u0627\u062A/\u0623\u062F\u0648\u064A\u0629.", "Eosinophilia: allergy/parasites/drugs."));
      out.textContent = L("\u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0627\u0644\u0645\u0637\u0644\u0642\u0629 \xD710\u2079/L \u2014 \u0639\u062F\u0644\u0627\u062A ", "Absolute counts \xD710\u2079/L \u2014 neutrophils ") + abs(neu) + L(" \xB7 \u0644\u0645\u0641\u0627\u0648\u064A\u0627\u062A ", " \xB7 lymphocytes ") + abs(lym) + L(" \xB7 \u062D\u0645\u0636\u0627\u062A ", " \xB7 eosinophils ") + abs(eos) + (flags.length ? " \u26A0 " + flags.join(" ") : " \u2705 " + L("\u0636\u0645\u0646 \u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A \u0627\u0644\u062A\u0642\u0631\u064A\u0628\u064A.", "Within rough teaching range."));
      save({ wbc: wbc.value, neu: neu.value, lym: lym.value, eos: eos.value });
    }
    [wbc, neu, lym, eos].forEach(function(x) {
      x.addEventListener("input", calc);
    });
    var groups = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];
    function canGive(d, r) {
      var abo = function(g) {
        return g.replace(/[+-]/, "");
      };
      var rh = function(g) {
        return g.slice(-1) === "+";
      };
      var aboOk = abo(d) === "O" || abo(r) === "AB" || abo(d) === abo(r);
      return aboOk && (!rh(d) || rh(r));
    }
    var donor = el("select", "apex237-input"), recip = el("select", "apex237-input");
    groups.forEach(function(g) {
      var a = el("option", null, g);
      a.value = g;
      donor.append(a);
      var b = el("option", null, g);
      b.value = g;
      recip.append(b);
    });
    donor.value = "O-";
    recip.value = "AB+";
    donor.setAttribute("aria-label", L("\u0627\u0644\u0645\u062A\u0628\u0631\u0639", "Donor"));
    recip.setAttribute("aria-label", L("\u0627\u0644\u0645\u062A\u0644\u0642\u064A", "Recipient"));
    var compat = el("div", "small");
    function drawCompat() {
      var ok = canGive(donor.value, recip.value);
      compat.textContent = (ok ? "\u2705 " : "\u274C ") + donor.value + " \u2192 " + recip.value + ": " + (ok ? L("\u0645\u062A\u0648\u0627\u0641\u0642 \u0644\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u062D\u0645\u0631\u0627\u0621 (\u062A\u0639\u0644\u064A\u0645\u064A).", "Compatible for red cells (educational).") : L("\u063A\u064A\u0631 \u0645\u062A\u0648\u0627\u0641\u0642 \u0644\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062F\u0645 \u0627\u0644\u062D\u0645\u0631\u0627\u0621.", "Incompatible for red cells.")) + L(" O- \u0645\u062A\u0628\u0631\u0639 \u0639\u0627\u0645\u060C AB+ \u0645\u062A\u0644\u0642\u064D \u0639\u0627\u0645.", " O- universal donor, AB+ universal recipient.");
    }
    donor.onchange = recip.onchange = drawCompat;
    body.append(
      out,
      el("h3", null, L("\u062A\u0648\u0627\u0641\u0642 \u0646\u0642\u0644 \u0627\u0644\u0643\u0631\u064A\u0627\u062A \u0627\u0644\u062D\u0645\u0631\u0627\u0621 ABO/Rh", "Red-cell ABO/Rh compatibility")),
      el("p", "small", L("\u0627\u0644\u0645\u062A\u0628\u0631\u0639 \u2190 \u0627\u0644\u0645\u062A\u0644\u0642\u064A", "Donor \u2192 recipient")),
      donor,
      recip,
      compat,
      el("p", "small muted", L("\u062A\u0639\u0644\u064A\u0645\u064A \u0641\u0642\u0637 \u2014 \u0646\u0642\u0644 \u0627\u0644\u062F\u0645 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u064A\u062A\u0637\u0644\u0628 \u0641\u062D\u0635 \u062A\u0648\u0627\u0641\u0642 \u0645\u062E\u0628\u0631\u064A \u0643\u0627\u0645\u0644.", "Educational only \u2014 real transfusion requires full laboratory cross-matching."))
    );
    calc();
    drawCompat();
  }
  function downloadsDash() {
    var body = openSheet(L("\u2B07 \u0627\u0644\u062A\u0646\u0632\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A", "\u2B07 Downloads & autosave"), "downloads");
    var out = el("div", "small", L("\u062C\u0627\u0631\u064D \u0641\u062D\u0635 \u0630\u0627\u0643\u0631\u0629 \u0627\u0644\u062C\u0647\u0627\u0632\u2026", "Checking device storage\u2026"));
    body.append(out);
    var row = el("div", "an-act");
    row.append(btn(L("\u{1F512} \u0627\u0637\u0644\u0628 \u062D\u0641\u0638\u064B\u0627 \u062F\u0627\u0626\u0645\u064B\u0627", "\u{1F512} Request persistent storage"), function() {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().then(function(ok) {
          out.append(el("p", null, ok ? L("\u2705 \u0648\u0627\u0641\u0642 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0639\u0644\u0649 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062F\u0627\u0626\u0645.", "\u2705 Browser granted persistent storage.") : L("\u26A0 \u0644\u0645 \u064A\u0648\u0627\u0641\u0642 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u2014 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A \u0627\u0644\u0639\u0627\u062F\u064A \u0645\u0627 \u0632\u0627\u0644 \u064A\u0639\u0645\u0644\u060C \u0648\u0644\u0627 \u062A\u0645\u0633\u062D \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u062A\u0635\u0641\u062D.", "\u26A0 Not granted \u2014 normal autosave still works; do not clear browser data.")));
        });
      }
    }, "pri"), btn(L("\u{1F4CA} \u0645\u0633\u062A\u0643\u0634\u0641 \u0627\u0644\u062A\u063A\u0637\u064A\u0629", "\u{1F4CA} Coverage explorer"), coverage));
    body.append(row, el(
      "p",
      "small muted",
      L(
        "\u0627\u0644\u0642\u0627\u0639\u062F\u0629: \u062D\u062F\u0651\u062B \u0645\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0648\u0623\u0646\u062A \u0645\u062A\u0635\u0644\u060C \u0641\u064A\u064F\u062D\u0641\u0638 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0648\u0627\u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u062A\u064A \u0641\u062A\u062D\u062A\u0647\u0627 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643\u060C \u062B\u0645 \u064A\u0639\u0645\u0644 \u062F\u0648\u0646 \u0646\u062A. \u0644\u0627 \u0632\u0631 \u062A\u0646\u0632\u064A\u0644 \u0625\u0644\u0632\u0627\u0645\u064A.",
        "Rule: update once while online; the app and models you opened autosave on your device, then work offline. No mandatory download button."
      )
    ));
    (async function() {
      var lines = [];
      lines.push(navigator.serviceWorker && navigator.serviceWorker.controller ? L("\u2705 \u0639\u0627\u0645\u0644 \u0627\u0644\u062E\u062F\u0645\u0629 \u064A\u062A\u062D\u0643\u0645 \u0628\u0627\u0644\u0635\u0641\u062D\u0629 (\u0648\u0636\u0639 \u062F\u0648\u0646 \u0646\u062A \u062C\u0627\u0647\u0632).", "\u2705 Service worker controls this page (offline ready).") : L("\u26A0 \u0639\u0627\u0645\u0644 \u0627\u0644\u062E\u062F\u0645\u0629 \u0644\u0627 \u064A\u062A\u062D\u0643\u0645 \u0628\u0639\u062F \u2014 \u0623\u0639\u062F \u0627\u0644\u062A\u062D\u0645\u064A\u0644 \u0645\u0631\u0629 \u0648\u0623\u0646\u062A \u0645\u062A\u0635\u0644.", "\u26A0 Service worker not controlling yet \u2014 reload once while online."));
      try {
        var keys = await caches.keys();
        for (var i = 0; i < keys.length; i++) {
          var c = await caches.open(keys[i]);
          var reqs = await c.keys();
          lines.push("\u2022 " + keys[i] + ": " + reqs.length + L(" \u0645\u0644\u0641\u064B\u0627 \u0645\u062D\u0641\u0648\u0638\u064B\u0627", " cached files"));
        }
        if (!keys.length) lines.push(L("\u0644\u0627 \u0630\u0627\u0643\u0631\u0629 \u0645\u062D\u0641\u0648\u0638\u0629 \u0628\u0639\u062F \u2014 \u0627\u0641\u062A\u062D \u0627\u0644\u062A\u0634\u0631\u064A\u062D \u0645\u0631\u0629 \u0648\u0623\u0646\u062A \u0645\u062A\u0635\u0644.", "No cache yet \u2014 open anatomy once while online."));
      } catch (e) {
        lines.push(L("\u062A\u0639\u0630\u0631 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0630\u0627\u0643\u0631\u0629 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0645\u062A\u0635\u0641\u062D.", "Cache API unavailable in this browser."));
      }
      try {
        if (navigator.storage && navigator.storage.estimate) {
          var est = await navigator.storage.estimate();
          lines.push(L("\u0645\u0633\u0627\u062D\u0629 \u0627\u0644\u062A\u0637\u0628\u064A\u0642 \u0627\u0644\u062A\u0642\u0631\u064A\u0628\u064A\u0629: ", "Approx. app storage: ") + ((est.usage || 0) / 1048576).toFixed(1) + " MB / " + ((est.quota || 0) / 1073741824).toFixed(1) + " GB");
        }
        if (navigator.storage && navigator.storage.persisted) {
          lines.push(await navigator.storage.persisted() ? L("\u2705 \u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062F\u0627\u0626\u0645 \u0645\u0641\u0639\u0651\u0644.", "\u2705 Persistent storage is on.") : L("\u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062F\u0627\u0626\u0645 \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644 \u0628\u0639\u062F (\u0632\u0631 \u0623\u0639\u0644\u0627\u0647).", "Persistent storage not on yet (button above)."));
        }
      } catch (e) {
      }
      out.textContent = "";
      lines.forEach(function(x) {
        out.append(el("p", null, x));
      });
      save({ downloadsChecked: (/* @__PURE__ */ new Date()).toISOString() });
    })();
  }
  function coverage() {
    var body = openSheet(L("\u{1F4CA} \u062A\u063A\u0637\u064A\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0628\u0635\u062F\u0642", "\u{1F4CA} Honest model coverage"), "coverage");
    var out = el("div", "small", L("\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026", "Loading\u2026"));
    body.append(out);
    fetch("./anatomy/coverage.json").then(function(r) {
      return r.json();
    }).then(function(cov) {
      out.textContent = "";
      out.append(
        el("h3", null, cov.elements + L(" \u0639\u0646\u0635\u0631\u064B\u0627 \xB7 ", " elements \xB7 ") + cov.concepts + L(" \u0645\u0641\u0647\u0648\u0645\u064B\u0627", " concepts")),
        el("p", null, L(cov.model_ar, cov.model_en))
      );
      var max = Math.max.apply(null, cov.systems.map(function(s) {
        return s.elements;
      }));
      cov.systems.forEach(function(s) {
        var row = el("div", "apex237-cov");
        var bar = el("div", "apex235-bar");
        var fill = el("i");
        fill.style.width = Math.max(2, Math.round(s.elements / max * 100)) + "%";
        bar.append(fill);
        row.append(el("span", null, s.system + " \xB7 " + s.elements), bar);
        out.append(row);
      });
      out.append(el("h3", null, L("\u0641\u062C\u0648\u0627\u062A \u0645\u0639\u0644\u0646\u0629", "Declared gaps")));
      (cov.gaps || []).forEach(function(g) {
        out.append(el("p", null, "\u26A0 " + L(g.ar, g.en)));
      });
      save({ coverageSeen: cov.elements });
    }).catch(function() {
      out.textContent = L("\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u062A\u063A\u0637\u064A\u0629 \u2014 \u0627\u0641\u062A\u062D\u0647\u0627 \u0645\u0631\u0629 \u0648\u0623\u0646\u062A \u0645\u062A\u0635\u0644 \u0644\u062A\u064F\u062D\u0641\u0638.", "Coverage failed to load \u2014 open once online to cache it.");
    });
  }
  function spotter() {
    var A = window.__anatomy;
    var body = openSheet(L("\u{1F3AF} \u0633\u0628\u0648\u062A\u0631 \u0645\u0624\u0642\u0651\u062A", "\u{1F3AF} Timed Spotter"), "spotter");
    if (!A || !A.parts || A.parts.length < 8) {
      body.append(el("p", null, L("\u0627\u0641\u062A\u062D \u0642\u0633\u0645 \u062A\u0634\u0631\u064A\u062D \u0623\u0648\u0644\u064B\u0627 \u062B\u0645 \u0639\u062F \u0644\u0644\u0633\u0628\u0648\u062A\u0631.", "Open an anatomy section first, then return.")));
      return;
    }
    var pool = A.parts.filter(function(p) {
      return !p.landmark && (p.ar || p.en);
    });
    var round = 0, score = 0, total = 10;
    function next() {
      clearInterval(timer);
      timer = 0;
      if (round >= total) {
        var prev = load();
        save({ spotterBest: Math.max(prev.spotterBest || 0, score), spotterLast: score + "/" + total });
        var card = document.querySelector(".an-card");
        if (card) card.style.visibility = "";
        body.textContent = "";
        body.append(
          el("h3", null, L("\u0646\u062A\u064A\u062C\u0629 \u0627\u0644\u0633\u0628\u0648\u062A\u0631: ", "Spotter score: ") + score + "/" + total),
          el("p", null, L("\u0623\u0641\u0636\u0644 \u0646\u062A\u064A\u062C\u0629 \u0645\u062D\u0641\u0648\u0638\u0629: ", "Saved best: ") + Math.max(prev.spotterBest || 0, score) + "/" + total)
        );
        var row = el("div", "an-act");
        row.append(btn(L("\u062C\u0648\u0644\u0629 \u062C\u062F\u064A\u062F\u0629", "New round"), spotter, "pri"), btn(L("\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0644\u0627\u062C", "Treatment menu"), menu));
        body.append(row);
        return;
      }
      round++;
      var cur = window.__anatomy;
      pool = cur.parts.filter(function(p) {
        return !p.landmark && (p.ar || p.en);
      });
      var target = pool[Math.floor(Math.random() * pool.length)];
      if (cur.setLabels) cur.setLabels(false);
      cur.choose(target.i, true);
      var card = document.querySelector(".an-card");
      if (card) card.style.visibility = "hidden";
      var opts = shuffle([target].concat(shuffle(pool.filter(function(p) {
        return p.i !== target.i;
      })).slice(0, 3)));
      var left = 20, done = false;
      body.textContent = "";
      var head = el("div", "apex235-stage", L("\u0633\u0628\u0648\u062A\u0631 ", "Spotter ") + round + "/" + total + " \xB7 \u23F1 " + left);
      body.append(head, el("h3", null, L("\u0645\u0627 \u0627\u0633\u0645 \u0627\u0644\u062C\u0632\u0621 \u0627\u0644\u0645\u064F\u0628\u0631\u0632 \u0641\u064A \u0627\u0644\u0646\u0645\u0648\u0630\u062C\u061F", "Name the highlighted part in the model")));
      var out = el("div", "small");
      var row = el("div", "an-act apex237-opts");
      function finish(ok) {
        if (done) return;
        done = true;
        clearInterval(timer);
        timer = 0;
        if (ok) score++;
        var c = document.querySelector(".an-card");
        if (c) c.style.visibility = "";
        out.textContent = (ok ? "\u2705 " : "\u274C ") + target.en + (target.concept && target.concept !== target.en ? " \xB7 " + target.concept : "");
        row.querySelectorAll("button").forEach(function(b) {
          b.disabled = true;
        });
        nav.hidden = false;
      }
      opts.forEach(function(p) {
        row.append(btn(p.en, function() {
          finish(p.i === target.i);
        }));
      });
      var nav = el("div", "an-act apex235-nav");
      nav.hidden = true;
      nav.append(btn(round === total ? L("\u0627\u0644\u0646\u062A\u064A\u062C\u0629", "Result") : L("\u0627\u0644\u062A\u0627\u0644\u064A", "Next"), next, "pri"));
      body.append(row, out, nav);
      timer = setInterval(function() {
        left--;
        head.textContent = L("\u0633\u0628\u0648\u062A\u0631 ", "Spotter ") + round + "/" + total + " \xB7 \u23F1 " + Math.max(0, left);
        if (left <= 0) finish(false);
      }, 1e3);
    }
    body.append(el("p", null, L(
      "10 \u0623\u062C\u0632\u0627\u0621 \u0645\u0646 \u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u062D\u0627\u0644\u064A\u060C 20 \u062B\u0627\u0646\u064A\u0629 \u0644\u0643\u0644 \u062C\u0632\u0621\u060C \u0627\u0644\u0623\u0633\u0645\u0627\u0621 \u0645\u062E\u0641\u064A\u0629 \u062D\u062A\u0649 \u062A\u062C\u064A\u0628.",
      "10 parts from the current section, 20 seconds each, names hidden until you answer."
    )));
    var start = el("div", "an-act");
    start.append(btn(L("\u0627\u0628\u062F\u0623 \u0627\u0644\u0633\u0628\u0648\u062A\u0631", "Start Spotter"), next, "pri"));
    body.append(start);
  }
  var FLOWS = {
    heart: { ar: "\u062A\u062F\u0641\u0642 \u0627\u0644\u062F\u0645 \u0641\u064A \u0627\u0644\u0642\u0644\u0628", en: "Blood flow through the heart", steps: [
      ["\u0623\u0630\u064A\u0646 \u0623\u064A\u0645\u0646", "Right atrium"],
      ["\u0628\u0637\u064A\u0646 \u0623\u064A\u0645\u0646", "Right ventricle"],
      ["\u0634\u0631\u064A\u0627\u0646 \u0631\u0626\u0648\u064A", "Pulmonary artery"],
      ["\u0631\u0626\u062A\u0627\u0646", "Lungs"],
      ["\u0623\u0630\u064A\u0646 \u0623\u064A\u0633\u0631", "Left atrium"],
      ["\u0628\u0637\u064A\u0646 \u0623\u064A\u0633\u0631", "Left ventricle"],
      ["\u0623\u0628\u0647\u0631", "Aorta"]
    ] },
    nephron: { ar: "\u0645\u0633\u0627\u0631 \u0627\u0644\u0631\u0634\u0627\u062D\u0629 \u0641\u064A \u0627\u0644\u0646\u0641\u0631\u0648\u0646", en: "Filtrate path in the nephron", steps: [
      ["\u0643\u0628\u064A\u0628\u0629", "Glomerulus"],
      ["\u0645\u062D\u0641\u0638\u0629 \u0628\u0648\u0645\u0627\u0646", "Bowman capsule"],
      ["\u0623\u0646\u0628\u0648\u0628 \u0642\u0631\u064A\u0628", "Proximal tubule"],
      ["\u0639\u0631\u0648\u0629 \u0647\u0646\u0644\u064A", "Loop of Henle"],
      ["\u0623\u0646\u0628\u0648\u0628 \u0628\u0639\u064A\u062F", "Distal tubule"],
      ["\u0642\u0646\u0627\u0629 \u062C\u0627\u0645\u0639\u0629", "Collecting duct"]
    ] },
    air: { ar: "\u0645\u0633\u0627\u0631 \u0627\u0644\u0647\u0648\u0627\u0621", en: "Air pathway", steps: [
      ["\u0623\u0646\u0641", "Nose"],
      ["\u0628\u0644\u0639\u0648\u0645", "Pharynx"],
      ["\u062D\u0646\u062C\u0631\u0629", "Larynx"],
      ["\u0631\u063A\u0627\u0645\u0649", "Trachea"],
      ["\u0642\u0635\u0628\u0629 \u0631\u0626\u064A\u0633\u064A\u0629", "Main bronchus"],
      ["\u0642\u0635\u064A\u0628\u0627\u062A", "Bronchioles"],
      ["\u062D\u0648\u064A\u0635\u0644\u0627\u062A", "Alveoli"]
    ] },
    portal: { ar: "\u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0628\u0627\u0628\u064A\u0629 \u0627\u0644\u0643\u0628\u062F\u064A\u0629", en: "Hepatic portal route", steps: [
      ["\u0623\u0645\u0639\u0627\u0621", "Gut"],
      ["\u0648\u0631\u064A\u062F \u0628\u0627\u0628\u064A", "Portal vein"],
      ["\u0643\u0628\u062F", "Liver"],
      ["\u0623\u0648\u0631\u062F\u0629 \u0643\u0628\u062F\u064A\u0629", "Hepatic veins"],
      ["\u0648\u0631\u064A\u062F \u0623\u062C\u0648\u0641 \u0633\u0641\u0644\u064A", "Inferior vena cava"],
      ["\u0623\u0630\u064A\u0646 \u0623\u064A\u0645\u0646", "Right atrium"]
    ] }
  };
  function organsFlow() {
    var body = openSheet(L("\u{1F9E0} \u062F\u0627\u062E\u0644 \u0627\u0644\u0623\u0639\u0636\u0627\u0621: \u0631\u062A\u0651\u0628 \u0627\u0644\u062A\u062F\u0641\u0642", "\u{1F9E0} Inside organs: order the flow"), "organs");
    var out = el("div");
    function play(key) {
      var f = FLOWS[key], picked = [];
      out.textContent = "";
      out.append(
        el("h3", null, f.en),
        el("p", "small", L("\u0627\u0636\u063A\u0637 \u0627\u0644\u062E\u0637\u0648\u0627\u062A \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0635\u062D\u064A\u062D.", "Tap the steps in the correct order."))
      );
      var status = el("div", "small");
      var row2 = el("div", "an-act apex237-opts");
      shuffle(f.steps.map(function(s, i) {
        return { s, i };
      })).forEach(function(x) {
        row2.append(btn(x.s[1], function() {
          if (x.i === picked.length) {
            picked.push(x.i);
            this.disabled = true;
            this.classList.add("pri");
            status.textContent = "\u2705 " + picked.length + "/" + f.steps.length;
            if (picked.length === f.steps.length) {
              status.textContent = L("\u{1F3C6} \u062A\u0631\u062A\u064A\u0628 \u0643\u0627\u0645\u0644 \u0635\u062D\u064A\u062D: ", "\u{1F3C6} Perfect order: ") + f.steps.map(function(s) {
                return s[1];
              }).join(" \u2190 ");
              var prev = load();
              var done = prev.flowsDone || {};
              done[key] = true;
              save({ flowsDone: done });
            }
          } else {
            status.textContent = L("\u274C \u0644\u064A\u0633\u062A \u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629 \u2014 \u0641\u0643\u0651\u0631 \u0641\u064A \u0627\u062A\u062C\u0627\u0647 \u0627\u0644\u062A\u062F\u0641\u0642.", "\u274C Not the next step \u2014 think about flow direction.");
          }
        }));
      });
      out.append(row2, status);
      save({ flowLast: key });
    }
    var row = el("div", "an-act");
    Object.keys(FLOWS).forEach(function(k) {
      row.append(btn(FLOWS[k].en, function() {
        play(k);
      }));
    });
    body.append(
      row,
      out,
      el("p", "small muted", L(
        "\u062D\u062F \u0645\u0639\u0644\u0646: \u0627\u0644\u0628\u0646\u0649 \u0627\u0644\u0645\u062C\u0647\u0631\u064A\u0629 (\u062D\u0648\u064A\u0635\u0644\u0627\u062A/\u0646\u0641\u0631\u0648\u0646\u0627\u062A) \u063A\u064A\u0631 \u0645\u0646\u0645\u0630\u062C\u0629 \u0643\u0627\u0645\u0644\u0629 \u2014 \u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0647\u0646\u0627 \u062A\u0639\u0644\u064A\u0645\u064A \u0648\u0627\u0644\u0642\u0641\u0632 \u062B\u0644\u0627\u062B\u064A \u0627\u0644\u0623\u0628\u0639\u0627\u062F \u0645\u0646 \xAB\u0623\u0639\u0636\u0627\u0621 \u0623\u0643\u062B\u0631\xBB.",
        "Declared limit: microscopic structures are not fully modeled \u2014 ordering is educational; 3D jumps live under More organs."
      ))
    );
    play(load().flowLast && FLOWS[load().flowLast] ? load().flowLast : "heart");
  }
  function labABG() {
    var body = openSheet(L("\u{1F9EA} \u0645\u062E\u062A\u0628\u0631: \u062A\u0641\u0633\u064A\u0631 \u063A\u0627\u0632\u0627\u062A \u0627\u0644\u062F\u0645 ABG", "\u{1F9EA} Lab: ABG interpreter"), "lab");
    function num(label, val, step) {
      var wrap = el("label", "apex237-field", label);
      var inp = el("input", "apex237-input");
      inp.type = "number";
      inp.value = String(val);
      inp.step = step || "1";
      wrap.append(inp);
      body.append(wrap);
      return inp;
    }
    var ph = num("pH (7.35\u20137.45)", 7.28, "0.01"), co2 = num("PaCO\u2082 mmHg (35\u201345)", 55), hco3 = num("HCO\u2083\u207B mmol/L (22\u201326)", 25), na = num("Na\u207A", 140), cl = num("Cl\u207B", 104);
    var out = el("div", "small");
    function calc() {
      var p = Number(ph.value), c = Number(co2.value), h = Number(hco3.value);
      var ag = (Number(na.value) || 0) - (Number(cl.value) || 0) - h;
      var msg;
      if (!p || !c || !h) msg = L("\u0623\u062F\u062E\u0644 \u0627\u0644\u0642\u064A\u0645 \u0627\u0644\u062B\u0644\u0627\u062B.", "Enter all three values.");
      else if (p < 7.35 && c > 45) msg = L("\u062D\u0645\u0627\u0636 \u062A\u0646\u0641\u0633\u064A: CO\u2082 \u0645\u062D\u062A\u0628\u0633 (\u062A\u0647\u0648\u064A\u0629 \u0646\u0627\u0642\u0635\u0629).", "Respiratory acidosis: retained CO\u2082 (hypoventilation).");
      else if (p < 7.35 && h < 22) msg = L("\u062D\u0645\u0627\u0636 \u0627\u0633\u062A\u0642\u0644\u0627\u0628\u064A: \u0628\u064A\u0643\u0631\u0628\u0648\u0646\u0627\u062A \u0645\u0646\u062E\u0641\u0636\u0629 \u2014 \u0627\u0641\u062D\u0635 \u0641\u062C\u0648\u0629 \u0627\u0644\u0623\u0646\u064A\u0648\u0646.", "Metabolic acidosis: low bicarbonate \u2014 check the anion gap.");
      else if (p > 7.45 && c < 35) msg = L("\u0642\u0644\u0627\u0621 \u062A\u0646\u0641\u0633\u064A: \u0641\u0631\u0637 \u062A\u0647\u0648\u064A\u0629 \u064A\u0637\u0631\u062F CO\u2082.", "Respiratory alkalosis: hyperventilation blows off CO\u2082.");
      else if (p > 7.45 && h > 26) msg = L("\u0642\u0644\u0627\u0621 \u0627\u0633\u062A\u0642\u0644\u0627\u0628\u064A: \u0628\u064A\u0643\u0631\u0628\u0648\u0646\u0627\u062A \u0632\u0627\u0626\u062F\u0629 (\u0642\u064A\u0621/\u0645\u062F\u0631\u0627\u062A \u063A\u0627\u0644\u0628\u064B\u0627).", "Metabolic alkalosis: excess bicarbonate (vomiting/diuretics often).");
      else if (p >= 7.35 && p <= 7.45 && (c < 35 || c > 45 || h < 22 || h > 26)) msg = L("pH \u0637\u0628\u064A\u0639\u064A \u0645\u0639 \u062E\u0644\u0644 \u0645\u0643\u0648\u0651\u0646\u0627\u062A: \u0627\u0636\u0637\u0631\u0627\u0628 \u0645\u0639\u0648\u064E\u0651\u0636 \u063A\u0627\u0644\u0628\u064B\u0627 \u2014 \u0642\u0627\u0631\u0646 \u0627\u0644\u0627\u062A\u062C\u0627\u0647\u0627\u062A.", "Normal pH with abnormal components: likely compensated disorder \u2014 compare directions.");
      else msg = L("\u0636\u0645\u0646 \u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u064A \u0627\u0644\u0637\u0628\u064A\u0639\u064A.", "Within the normal teaching range.");
      out.textContent = msg + " \xB7 " + L("\u0641\u062C\u0648\u0629 \u0627\u0644\u0623\u0646\u064A\u0648\u0646 = ", "Anion gap = ") + ag.toFixed(0) + L(" (\u0637\u0628\u064A\u0639\u064A \u062A\u0642\u0631\u064A\u0628\u064B\u0627 8\u201316\u061B \u0645\u0631\u062A\u0641\u0639\u0629 = \u062D\u0645\u0627\u0636 \u0628\u0641\u062C\u0648\u0629: \u0643\u064A\u062A\u0648\u0646\u064A/\u0644\u0628\u0646\u064A/\u0643\u0644\u0648\u064A/\u0633\u0645\u0648\u0645).", " (roughly 8\u201316; high = gap acidosis: keto/lactic/renal/toxins).");
      save({ abg: [ph.value, co2.value, hco3.value] });
    }
    [ph, co2, hco3, na, cl].forEach(function(x) {
      x.addEventListener("input", calc);
    });
    body.append(out, el(
      "p",
      "small muted",
      L(
        "\u062A\u0639\u0644\u064A\u0645\u064A \u0641\u0642\u0637 \u0648\u0644\u064A\u0633 \u062A\u0634\u062E\u064A\u0635\u064B\u0627. \u0627\u0644\u0642\u0627\u0639\u062F\u0629: pH \u064A\u062D\u062F\u062F \u0627\u0644\u062D\u0645\u0627\u0636/\u0627\u0644\u0642\u0644\u0627\u0621\u060C CO\u2082 \u062A\u0646\u0641\u0633\u064A\u060C HCO\u2083 \u0627\u0633\u062A\u0642\u0644\u0627\u0628\u064A.",
        "Educational only, not diagnosis. Rule: pH sets acidosis/alkalosis, CO\u2082 is respiratory, HCO\u2083 metabolic."
      )
    ));
    calc();
  }
  function displayPlus() {
    var body = openSheet(L("\u{1F39B} \u0634\u0641\u0627\u0641\u064A\u0629 \u0648\u062A\u0628\u0627\u0639\u062F \u0645\u062A\u0642\u062F\u0645", "\u{1F39B} Transparency & explode plus"), "display");
    var out = el("div", "small");
    function layers() {
      var A = window.__anatomy;
      if (!A) return [];
      var keys = [];
      try {
        keys = Object.keys(A.layers());
      } catch (e) {
      }
      if (A.curSys && keys.indexOf(A.curSys) < 0) keys.push(A.curSys);
      return keys;
    }
    function ghost() {
      var A = window.__anatomy;
      if (!A || !A.setLayerOpacity) return;
      layers().forEach(function(k) {
        A.setLayerOpacity(k, k === A.curSys ? 1 : 0.15);
      });
      save({ ghost: A.curSys });
      out.textContent = layers().length > 1 ? L("\u{1F47B} \u0648\u0636\u0639 \u0627\u0644\u0634\u0628\u062D: \u0637\u0628\u0642\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0648\u0627\u0636\u062D\u0629 \u0648\u0627\u0644\u0628\u0642\u064A\u0629 15%.", "\u{1F47B} Ghost mode: current layer solid, others 15%.") : L("\u{1F47B} \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645 \u0637\u0628\u0642\u0629 \u0648\u0627\u062D\u062F\u0629 \u2014 \u0627\u0644\u0634\u0628\u062D \u064A\u0638\u0647\u0631 \u0641\u064A \u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0645\u062A\u0639\u062F\u062F\u0629 \u0627\u0644\u0637\u0628\u0642\u0627\u062A\u061B \u062A\u0641\u0636\u064A\u0644\u0643 \u0645\u062D\u0641\u0648\u0638.", "\u{1F47B} This section has one layer \u2014 ghost shows in multi-layer sections; preference saved.");
    }
    function resetOp() {
      var A = window.__anatomy;
      if (!A || !A.setLayerOpacity) return;
      layers().forEach(function(k) {
        A.setLayerOpacity(k, 1);
      });
      save({ ghost: null });
      out.textContent = L("\u2705 \u0643\u0644 \u0627\u0644\u0637\u0628\u0642\u0627\u062A 100%.", "\u2705 All layers 100%.");
    }
    function explodeStep(d) {
      var A = window.__anatomy;
      if (!A || !A.setExplode) return;
      var v = Math.max(0, Math.min(1, (A.explode || 0) + d));
      A.setExplode(v);
      save({ explode: Math.round(v * 100) });
      out.textContent = L("\u0627\u0644\u062A\u0628\u0627\u0639\u062F \u0627\u0644\u0622\u0646 ", "Explode now ") + Math.round(v * 100) + "%";
    }
    var row = el("div", "an-act");
    row.append(
      btn(L("\u{1F47B} \u0634\u0628\u062D \u0627\u0644\u0628\u0642\u064A\u0629", "\u{1F47B} Ghost others"), ghost, "pri"),
      btn(L("\u21BA \u0634\u0641\u0627\u0641\u064A\u0629 \u0643\u0627\u0645\u0644\u0629", "\u21BA Full opacity"), resetOp),
      btn(L("\u062A\u0628\u0627\u0639\u062F \u221210%", "Explode \u221210%"), function() {
        explodeStep(-0.1);
      }),
      btn(L("\u062A\u0628\u0627\u0639\u062F +10%", "Explode +10%"), function() {
        explodeStep(0.1);
      }),
      btn(L("\u062A\u0628\u0627\u0639\u062F 0%", "Explode 0%"), function() {
        explodeStep(-1);
      }),
      btn(L("\u062A\u0628\u0627\u0639\u062F 100%", "Explode 100%"), function() {
        explodeStep(1);
      }),
      btn(L("\u{1F3F7} \u062A\u0628\u062F\u064A\u0644 \u0627\u0644\u0623\u0633\u0645\u0627\u0621", "\u{1F3F7} Toggle labels"), function() {
        var A = window.__anatomy;
        if (A && A.setLabels) {
          A.setLabels(!A.labelsOn);
          save({ labels: !!A.labelsOn });
        }
      }),
      btn(L("\u26F6 \u062A\u0623\u0637\u064A\u0631", "\u26F6 Frame"), function() {
        var A = window.__anatomy;
        if (A && A.frameAll) A.frameAll();
      })
    );
    body.append(row, out, el(
      "p",
      "small muted",
      L(
        "\u062A\u0641\u0636\u064A\u0644\u0627\u062A\u0643 \u062A\u064F\u062D\u0641\u0638 \u0648\u062A\u064F\u0639\u0627\u062F \u0628\u0639\u062F \u0625\u0639\u0627\u062F\u0629 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0639\u0627\u0631\u0636 (\u062A\u0631\u0642\u064A\u0629 \u0627\u0644\u062C\u0648\u062F\u0629). \u0645\u0646\u0632\u0644\u0642 \u0627\u0644\u0634\u0641\u0627\u0641\u064A\u0629 \u0627\u0644\u062F\u0642\u064A\u0642 \u0628\u062E\u0637\u0648\u0627\u062A 5% \u0641\u064A \u0644\u0648\u062D\u0629 \u0627\u0644\u0637\u0628\u0642\u0627\u062A.",
        "Preferences autosave and re-apply after viewer restarts (quality upgrade). Fine 5% opacity slider is in the layers panel."
      )
    ));
  }
  function listPlus() {
    var A = window.__anatomy;
    var body = openSheet(L("\u{1F4CB} \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0623\u062C\u0632\u0627\u0621 \u0627\u0644\u0645\u062A\u0642\u062F\u0645\u0629", "\u{1F4CB} Advanced parts list"), "list");
    if (!A || !A.parts) {
      body.append(el("p", null, L("\u0627\u0641\u062A\u062D \u0642\u0633\u0645 \u062A\u0634\u0631\u064A\u062D \u0623\u0648\u0644\u064B\u0627.", "Open an anatomy section first.")));
      return;
    }
    var inp = el("input", "apex237-input");
    inp.type = "search";
    inp.placeholder = L("\u0635\u0641\u0650\u0651 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0639\u0631\u0628\u064A/\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u2026", "Filter list Arabic/English\u2026");
    inp.setAttribute("aria-label", inp.placeholder);
    var sort = el("select", "apex237-input");
    sort.setAttribute("aria-label", L("\u0627\u0644\u062A\u0631\u062A\u064A\u0628", "Sort"));
    [["name", L("\u0623\u0628\u062C\u062F\u064A", "Alphabetical")], ["layer", L("\u062D\u0633\u0628 \u0627\u0644\u0637\u0628\u0642\u0629", "By layer")]].forEach(function(x) {
      var o = el("option", null, x[1]);
      o.value = x[0];
      sort.append(o);
    });
    var head = el("div", "apex235-stage");
    var list = el("div", "apex237-list");
    var shown = 100;
    function draw() {
      var cur = window.__anatomy;
      var q = norm(inp.value);
      var rows = cur.parts.filter(function(p) {
        return !q || norm((p.ar || "") + " " + (p.en || "") + " " + (p.concept || "")).indexOf(q) >= 0;
      });
      rows.sort(function(a, b) {
        if (sort.value === "layer") return String(a.layer).localeCompare(String(b.layer)) || String(a.en).localeCompare(String(b.en));
        return String(a.en).localeCompare(String(b.en));
      });
      head.textContent = L("\u0639\u0631\u0636 ", "Showing ") + Math.min(shown, rows.length) + "/" + rows.length;
      list.textContent = "";
      rows.slice(0, shown).forEach(function(p) {
        var r = btn(p.en + " \xB7 " + (p.layer || ""), function() {
          window.__anatomy.choose(p.i, true);
        }, "apex237-rowbtn");
        list.append(r);
      });
      if (rows.length > shown) {
        list.append(btn(
          L("\u0639\u0631\u0636 100 \u0623\u062E\u0631\u0649 (\u062A\u0628\u0642\u0651\u0649 " + (rows.length - shown) + ")", "Show 100 more (" + (rows.length - shown) + " left)"),
          function() {
            shown += 100;
            draw();
          },
          "pri"
        ));
      }
    }
    inp.addEventListener("input", function() {
      shown = 100;
      draw();
    });
    sort.onchange = draw;
    body.append(inp, sort, head, list);
    draw();
  }
  var NAMES = null, SYN = {
    acl: "anterior cruciate ligament",
    pcl: "posterior cruciate ligament",
    rbc: "red blood cell",
    wbc: "white blood cell",
    tmj: "temporomandibular",
    "\u0635\u0644\u064A\u0628\u064A": "cruciate ligament",
    "\u0647\u0644\u0627\u0644": "meniscus",
    "\u0637\u062D\u0627\u0644": "spleen",
    "\u0631\u062D\u0645": "uterus",
    "\u0645\u0628\u064A\u0636": "ovary"
  };
  function globalSearch() {
    var body = openSheet(L("\u{1F50E} \u0628\u062D\u062B \u0634\u0627\u0645\u0644 \u0641\u064A \u0643\u0644 \u0627\u0644\u062C\u0633\u0645", "\u{1F50E} Whole-body search"), "search");
    var inp = el("input", "apex237-input");
    inp.type = "search";
    inp.placeholder = L("\u0627\u0628\u062D\u062B \u0641\u064A 2462 \u0639\u0646\u0635\u0631\u064B\u0627: ACL\u060C \u0635\u0644\u064A\u0628\u064A\u060C spleen\u060C \u0637\u062D\u0627\u0644\u2026", "Search 2,462 elements: ACL, cruciate, spleen\u2026");
    inp.setAttribute("aria-label", inp.placeholder);
    var status = el("div", "small muted", NAMES ? "" : L("\u062C\u0627\u0631\u064D \u062A\u062D\u0645\u064A\u0644 \u0641\u0647\u0631\u0633 \u0627\u0644\u0623\u0633\u0645\u0627\u0621 (\u064A\u064F\u062D\u0641\u0638 \u0628\u0639\u062F \u0623\u0648\u0644 \u0645\u0631\u0629)\u2026", "Loading name index (cached after first time)\u2026"));
    var list = el("div", "apex237-list");
    var recent = load().recentSearch || [];
    function drawRecent() {
      if (!recent.length || inp.value) return;
      list.textContent = "";
      list.append(el("p", "small muted", L("\u0628\u062D\u062B\u0643 \u0627\u0644\u0623\u062E\u064A\u0631:", "Recent:")));
      recent.slice(0, 6).forEach(function(r) {
        list.append(btn(r, function() {
          inp.value = r;
          draw();
        }));
      });
    }
    function draw() {
      if (!NAMES) return;
      var raw = inp.value.trim(), q = norm(SYN[norm(raw)] || SYN[raw.toLowerCase()] || raw);
      list.textContent = "";
      if (!q) {
        drawRecent();
        return;
      }
      var hits = NAMES.filter(function(n) {
        return n.key.indexOf(q) >= 0;
      }).sort(function(a, b) {
        return a.key.indexOf(q) - b.key.indexOf(q) || a.en.length - b.en.length;
      }).slice(0, 40);
      status.textContent = hits.length + L(" \u0646\u062A\u064A\u062C\u0629 (\u0623\u0641\u0636\u0644 40)", " results (top 40)");
      hits.forEach(function(n) {
        list.append(btn(n.en + " \xB7 " + n.system, function() {
          var rec = [raw].concat(recent.filter(function(x) {
            return x !== raw;
          })).slice(0, 8);
          save({ recentSearch: rec });
          recent = rec;
          var re = new RegExp("^" + n.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i");
          jump(n.system, n.pack, re).then(function() {
            status.textContent = "\u2705 " + n.en;
          });
        }, "apex237-rowbtn"));
      });
      if (!hits.length) list.append(el("p", "small", L("\u0644\u0627 \u0646\u062A\u064A\u062C\u0629 \u2014 \u062C\u0631\u0651\u0628 \u0645\u0631\u0627\u062F\u0641\u064B\u0627 \u0623\u0648 \u062C\u0632\u0621\u064B\u0627 \u0623\u0642\u0635\u0631.", "No match \u2014 try a synonym or shorter part.")));
    }
    inp.addEventListener("input", draw);
    body.append(inp, status, list);
    if (NAMES) {
      status.textContent = NAMES.length + L(" \u0639\u0646\u0635\u0631\u064B\u0627 \u0641\u064A \u0627\u0644\u0641\u0647\u0631\u0633", " elements indexed");
      drawRecent();
    } else {
      fetch("./anatomy/names.json").then(function(r) {
        return r.json();
      }).then(function(data) {
        NAMES = Object.keys(data).map(function(k) {
          var v = data[k];
          return {
            ar: v.ar,
            en: v.en,
            system: v.system,
            pack: v.pack,
            key: norm((v.ar || "") + " " + (v.en || "") + " " + (v.concept || "") + " " + (v.concept_ar || "") + " " + (v.aliases_en || []).join(" ") + " " + (v.aliases_ar || []).join(" "))
          };
        });
        status.textContent = NAMES.length + L(" \u0639\u0646\u0635\u0631\u064B\u0627 \u0641\u064A \u0627\u0644\u0641\u0647\u0631\u0633 \u2014 \u0627\u0628\u062D\u062B \u0627\u0644\u0622\u0646", " elements indexed \u2014 search now");
        draw();
        drawRecent();
      }).catch(function() {
        status.textContent = L("\u062A\u0639\u0630\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0641\u0647\u0631\u0633 \u2014 \u0627\u0641\u062A\u062D\u0647 \u0645\u0631\u0629 \u0648\u0623\u0646\u062A \u0645\u062A\u0635\u0644 \u0644\u064A\u064F\u062D\u0641\u0638.", "Index failed \u2014 open once online to cache it.");
      });
    }
  }
  function mixedExam() {
    quizSheet(
      L("\u{1F4DD} \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u062E\u062A\u0644\u0637 \u0645\u0624\u0642\u0651\u062A", "\u{1F4DD} Timed mixed exam"),
      "exam",
      EXAM_Q,
      "exam",
      "20 \u0633\u0624\u0627\u0644\u064B\u0627 \u0645\u0646 \u0623\u0636\u0639\u0641 \u0627\u0644\u0628\u0646\u0648\u062F\u060C \u0645\u062E\u0644\u0648\u0637\u0629\u060C \u0645\u0639 \u0634\u0631\u062D \u0641\u0648\u0631\u064A \u0648\u0646\u062A\u064A\u062C\u0629 \u062D\u0633\u0628 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u062A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.",
      "20 questions from the weakest items, shuffled, instant explanations, per-topic score autosaved."
    );
  }
  var MODULES = [
    ["\u{1F33F} \u0644\u0645\u0641\u064A/\u062C\u0644\u062F/\u0645\u0641\u0627\u0635\u0644 \u2014 \u0645\u062F\u0631\u0628", "\u{1F33F} Lymph/skin/joints trainer", weakTrainer],
    ["\u{1F524} \u0641\u0643\u0651\u0643 \u0627\u0644\u0645\u0635\u0637\u0644\u062D\u0627\u062A", "\u{1F524} Terminology decoder", terms],
    ["\u{1F9B4} \u0645\u062E\u062A\u0628\u0631 \u0627\u0644\u0645\u0641\u0627\u0635\u0644", "\u{1F9B4} Joints lab", jointsLab],
    ["\u{1F6E0} \u0627\u0635\u0646\u0639 \u062A\u0637\u0628\u064A\u0642\u0643", "\u{1F6E0} Build your app", buildApp],
    ["\u2640 \u0627\u0644\u062F\u0648\u0631\u0629 \u0648\u0627\u0644\u0623\u0646\u062B\u0649", "\u2640 Cycle & female", femaleCycle],
    ["\u{1FA78} \u0645\u0643\u0648\u0646\u0627\u062A \u0627\u0644\u062F\u0645 \u0648\u0627\u0644\u062A\u0648\u0627\u0641\u0642", "\u{1FA78} Blood & compatibility", bloodCalc],
    ["\u2B07 \u0627\u0644\u062A\u0646\u0632\u064A\u0644\u0627\u062A \u0648\u0627\u0644\u062D\u0641\u0638 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A", "\u2B07 Downloads & autosave", downloadsDash],
    ["\u{1F4CA} \u0645\u0633\u062A\u0643\u0634\u0641 \u0627\u0644\u062A\u063A\u0637\u064A\u0629", "\u{1F4CA} Coverage explorer", coverage],
    ["\u{1F3AF} \u0633\u0628\u0648\u062A\u0631 \u0645\u0624\u0642\u0651\u062A", "\u{1F3AF} Timed Spotter", spotter],
    ["\u{1F9E0} \u062F\u0627\u062E\u0644 \u0627\u0644\u0623\u0639\u0636\u0627\u0621: \u062A\u062F\u0641\u0642", "\u{1F9E0} Inside organs: flow", organsFlow],
    ["\u{1F9EA} \u0645\u062E\u062A\u0628\u0631 ABG", "\u{1F9EA} ABG lab", labABG],
    ["\u{1F39B} \u0634\u0641\u0627\u0641\u064A\u0629/\u062A\u0628\u0627\u0639\u062F \u0645\u062A\u0642\u062F\u0645", "\u{1F39B} Transparency/explode plus", displayPlus],
    ["\u{1F4CB} \u0642\u0627\u0626\u0645\u0629 \u0645\u062A\u0642\u062F\u0645\u0629", "\u{1F4CB} Advanced list", listPlus],
    ["\u{1F50E} \u0628\u062D\u062B \u0634\u0627\u0645\u0644", "\u{1F50E} Whole-body search", globalSearch],
    ["\u{1F4DD} \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u062E\u062A\u0644\u0637", "\u{1F4DD} Mixed exam", mixedExam]
  ];
  function menu() {
    var body = openSheet(L("\u{1F9EA} \u0639\u0644\u0627\u062C \u0623\u0636\u0639\u0641 \u0628\u0646\u0648\u062F \u0627\u0644\u062A\u0634\u0631\u064A\u062D v5.237", "\u{1F9EA} Weakest-anatomy treatment v5.237"), "menu");
    var p = load();
    body.append(el(
      "p",
      "small",
      L(
        "\u062A\u0642\u064A\u064A\u0645 v5.236 \u0643\u0627\u0646 6.8/10. \u0643\u0644 \u0628\u0646\u062F \u0636\u0639\u064A\u0641 \u0644\u0647 \u0623\u062F\u0627\u0629 \u062A\u0641\u0627\u0639\u0644\u064A\u0629 \u0647\u0646\u0627\u060C \u0648\u0646\u062A\u0627\u0626\u062C\u0643 \u062A\u064F\u062D\u0641\u0638 \u062A\u0644\u0642\u0627\u0626\u064A\u064B\u0627 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0643.",
        "v5.236 scored 6.8/10. Every weak item has an interactive tool here; results autosave on your device."
      )
    ));
    if (p.examLast || p.spotterLast) {
      body.append(el("p", "small", L("\u0622\u062E\u0631 \u0627\u0645\u062A\u062D\u0627\u0646: ", "Last exam: ") + (p.examLast || "\u2014") + L(" \xB7 \u0622\u062E\u0631 \u0633\u0628\u0648\u062A\u0631: ", " \xB7 Last Spotter: ") + (p.spotterLast || "\u2014")));
    }
    var grid = el("div", "apex237-grid");
    MODULES.forEach(function(m) {
      grid.append(btn(L(m[0], m[1]), m[2]));
    });
    body.append(grid);
  }
  function ensureTools() {
    var tools = document.querySelector(".an-root .an-oldtools .apex235-tools");
    if (!tools || tools.dataset.apex237) return;
    tools.dataset.apex237 = "1";
    var collapse = tools.querySelector(".apex235-collapse");
    var mine = [
      btn(L("\u{1F9EA} \u0639\u0644\u0627\u062C \u0627\u0644\u0636\u0639\u064A\u0641", "\u{1F9EA} Fix the weak"), menu),
      btn(L("\u{1F50E} \u0628\u062D\u062B \u0634\u0627\u0645\u0644", "\u{1F50E} Search all"), globalSearch),
      btn(L("\u{1F3AF} \u0633\u0628\u0648\u062A\u0631", "\u{1F3AF} Spotter"), spotter),
      btn(L("\u{1F4DD} \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u062E\u062A\u0644\u0637", "\u{1F4DD} Mixed exam"), mixedExam)
    ];
    mine.forEach(function(b) {
      b.classList.add("apex237-chip");
      tools.insertBefore(b, collapse || null);
    });
  }
  var mo = new MutationObserver(function() {
    if (document.body.classList.contains("anatomy-route")) ensureTools();
  });
  var lastViewer = null;
  setInterval(function() {
    var A = window.__anatomy;
    if (!A || A === lastViewer) return;
    lastViewer = A;
    var p = load();
    try {
      if (p.explode != null && A.setExplode) A.setExplode(p.explode / 100);
      if (p.labels != null && A.setLabels) A.setLabels(!!p.labels);
      if (p.ghost && A.setLayerOpacity && A.layers) {
        Object.keys(A.layers()).forEach(function(k) {
          A.setLayerOpacity(k, k === p.ghost ? 1 : 0.15);
        });
      }
    } catch (e) {
    }
  }, 900);
  function boot() {
    ensureTools();
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
  window.__apexV5237 = {
    menu,
    weakTrainer,
    terms,
    jointsLab,
    buildApp,
    femaleCycle,
    bloodCalc,
    downloadsDash,
    coverage,
    spotter,
    organsFlow,
    labABG,
    displayPlus,
    listPlus,
    globalSearch,
    mixedExam,
    closeSheet,
    MODULES,
    EXAM_Q,
    ROOTS,
    norm,
    load
  };
})();
