(function() {
  "use strict";
  var SOURCE_REF = "sameh-doss-lower-limb";
  var DECK_ID = "deck_sameh_lower";
  var DECK_NAME = "\u0633\u0627\u0645\u062D \u062F\u0648\u0632 \u2014 \u0627\u0644\u0637\u0631\u0641 \u0627\u0644\u0633\u0641\u0644\u064A (284)";
  var PROGRESS_KEY = "apex.lower.progress.v2";
  var OK_RATING = 3;
  function samehGuid(lessonId, cardIndex) {
    return "sameh-" + lessonId + "-" + cardIndex;
  }
  function newSchedule(now) {
    return { state: "new", step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0 };
  }
  function buildSamehCards(lower, now) {
    if (!lower || !Array.isArray(lower.lessons)) throw new Error("lower-limb.json: lessons[] missing");
    var register = new Map((lower.coverageRegister || []).map(function(r) {
      return [r.page, r.lessonIds || []];
    }));
    var cards = [];
    var problems = [];
    lower.lessons.forEach(function(lesson) {
      var pageList = Array.isArray(lesson.pageList) ? lesson.pageList : [];
      if (!lesson.id || !pageList.length || !Array.isArray(lesson.cards)) {
        problems.push("lesson " + (lesson.id || "?") + ": missing id/pageList/cards");
        return;
      }
      var prov = lesson.provenance || {};
      if (String(prov.referencePages) !== String(lesson.pages)) {
        problems.push("lesson " + lesson.id + ": provenance.referencePages=" + prov.referencePages + " != pages=" + lesson.pages);
      }
      pageList.forEach(function(p) {
        if ((register.get(p) || []).indexOf(lesson.id) < 0) problems.push("lesson " + lesson.id + ": page " + p + " not in coverageRegister");
      });
      lesson.cards.forEach(function(c, cardIndex) {
        if (!c.frontAr || !c.backAr) {
          problems.push("lesson " + lesson.id + " card " + cardIndex + ": missing frontAr/backAr");
          return;
        }
        var guid = samehGuid(lesson.id, cardIndex);
        var card = {
          id: "card_" + guid,
          deckId: DECK_ID,
          noteId: "note_" + guid,
          guid,
          ord: cardIndex,
          type: "basic",
          fields: { front: c.frontAr, back: c.backAr },
          frontEn: c.frontEn || "",
          backEn: c.backEn || "",
          cardType: c.type || "recall",
          tags: ["sameh", "lower-limb", "lesson:" + lesson.id, "chapter:" + lesson.chapter],
          lessonId: lesson.id,
          cardIndex,
          chapter: lesson.chapter,
          unitId: lesson.unitId || null,
          page: pageList[0],
          pageList: pageList.slice(),
          pages: String(lesson.pages),
          sourceRef: SOURCE_REF,
          docId: null,
          lessonTitleAr: lesson.titleAr || "",
          lessonTitleEn: lesson.titleEn || "",
          created: now,
          updated: now
        };
        var sched = newSchedule(now);
        Object.keys(sched).forEach(function(k) {
          card[k] = sched[k];
        });
        cards.push(card);
      });
    });
    if (problems.length) throw new Error("link integrity problems:\n" + problems.join("\n"));
    return cards;
  }
  function missingSamehCards(existingCards, built) {
    var have = new Set((existingCards || []).map(function(c) {
      return c.guid;
    }));
    return built.filter(function(c) {
      return !have.has(c.guid);
    });
  }
  function isLinkedCard(card) {
    return !!card && typeof card.lessonId === "string" && Number.isInteger(card.cardIndex) && card.sourceRef === SOURCE_REF;
  }
  function applyRatingToProgress(progress, card, rating, ts) {
    if (!isLinkedCard(card)) return progress;
    var r = Number(rating);
    if ([1, 2, 3, 4].indexOf(r) < 0) return progress;
    var p = progress && typeof progress === "object" ? progress : { lessons: {}, last: null };
    var lessons = Object.assign({}, p.lessons || {});
    var rec = Object.assign({}, lessons[card.lessonId] || {});
    var cards = Object.assign({}, rec.cards || {});
    cards[card.cardIndex] = r >= OK_RATING;
    rec.cards = cards;
    rec.ts = ts;
    lessons[card.lessonId] = rec;
    return Object.assign({}, p, { lessons });
  }
  function onReviewed(card, rating, ts) {
    if (!isLinkedCard(card)) return false;
    var progress;
    try {
      progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{"lessons":{},"last":null}');
    } catch (e) {
      progress = { lessons: {}, last: null };
    }
    var next = applyRatingToProgress(progress, card, rating, ts || Date.now());
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    return true;
  }
  function privateSheetMeta() {
    try {
      var m = JSON.parse(localStorage.getItem("apex.lower.privateSheet.v1") || "null");
      return m && m.blobId ? m : null;
    } catch (e) {
      return null;
    }
  }
  function sourceChip(card, h, lang) {
    if (!isLinkedCard(card) || typeof h !== "function") return null;
    var ar = lang === "ar";
    var meta = privateSheetMeta();
    var label = ar ? "\u0633\u0627\u0645\u062D \u062F\u0648\u0632 \u0635 " + card.pages + (card.lessonTitleAr ? " \xB7 " + card.lessonTitleAr : "") : "Sameh Doss p." + card.pages + (card.lessonTitleEn ? " \xB7 " + card.lessonTitleEn : "");
    var open = function() {
      try {
        if (meta) {
          var off = meta.pageOffset || 0;
          localStorage.setItem("apex.lower.view", JSON.stringify({ kind: "sheet", page: Math.max(1, (card.page || 1) - off), lessonId: card.lessonId }));
        } else {
          localStorage.setItem("apex.lower.view", JSON.stringify({ kind: "lesson", lessonId: card.lessonId }));
        }
      } catch (e) {
      }
      location.hash = "#/anatomy";
    };
    return h(
      "div",
      { style: { maxWidth: "760px", margin: "12px auto 0", textAlign: "center" } },
      h(
        "button",
        { class: "btn tertiary small", type: "button", onclick: open },
        (meta ? ar ? "\u{1F4C4} \u0627\u0641\u062A\u062D \u0627\u0644\u0634\u064A\u062A \u2014 " : "\u{1F4C4} Open sheet \u2014 " : ar ? "\u{1F9B5} \u0627\u0641\u062A\u062D \u0627\u0644\u062F\u0631\u0633 \u2014 " : "\u{1F9B5} Open lesson \u2014 ") + label
      )
    );
  }
  var seeding = null;
  var lowerCache = null;
  function dbApi() {
    try {
      return window.__r ? window.__r("js/database/db.js") : null;
    } catch (e) {
      return null;
    }
  }
  function loadLower() {
    if (lowerCache) return Promise.resolve(lowerCache);
    return fetch("./anatomy/lower-limb.json").then(function(r) {
      if (!r.ok) throw new Error("lower-limb.json HTTP " + r.status);
      return r.json();
    }).then(function(j) {
      lowerCache = j;
      return j;
    });
  }
  function seedNow() {
    if (seeding) return seeding;
    var db = dbApi();
    if (!db) return Promise.resolve({ seeded: 0, skipped: "db-not-ready" });
    seeding = loadLower().then(function(lower) {
      var built = buildSamehCards(lower, Date.now());
      return db.get("decks", DECK_ID).then(function(deck) {
        var deckP = deck ? Promise.resolve(deck) : db.put("decks", { id: DECK_ID, name: DECK_NAME, parentId: null, created: Date.now(), updated: Date.now() });
        return deckP.then(function() {
          return db.getAll("cards");
        }).then(function(existing) {
          var missing = missingSamehCards(existing, built);
          if (!missing.length) return { seeded: 0, total: built.length };
          return db.putMany("cards", missing).then(function() {
            return { seeded: missing.length, total: built.length };
          });
        });
      });
    }).then(function(res) {
      seeding = null;
      return res;
    }, function(err) {
      seeding = null;
      throw err;
    });
    return seeding;
  }
  function maybeSeed() {
    var hash = location.hash || "";
    if (hash.indexOf("flashcards") < 0) return;
    seedNow().catch(function() {
    });
  }
  addEventListener("hashchange", maybeSeed);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", maybeSeed);
  else maybeSeed();
  window.ApexCardsBridge = {
    onReviewed,
    sourceChip,
    seedNow,
    isLinkedCard,
    buildSamehCards,
    missingSamehCards,
    applyRatingToProgress,
    DECK_ID,
    SOURCE_REF
  };
})();
(function() {
  "use strict";
  if (window.__apexPptSaveFix) return;
  window.__apexPptSaveFix = true;
  var PPTX_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  function ar() {
    return (document.documentElement.lang || "ar") !== "en";
  }
  function L(a, e) {
    return ar() ? a : e;
  }
  function mb(n) {
    return (n / 1048576).toFixed(2) + " MB";
  }
  var busy = false, busyTimer = null;
  function setBusy(on, btn) {
    busy = on;
    if (btn) {
      btn.style.opacity = on ? "0.55" : "";
      btn.setAttribute("aria-busy", on ? "true" : "false");
    }
    if (busyTimer) {
      clearTimeout(busyTimer);
      busyTimer = null;
    }
    if (on) busyTimer = setTimeout(function() {
      setBusy(false, btn);
    }, 12e4);
  }
  document.addEventListener("click", function(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!b) return;
    var t = (b.textContent || "").trim();
    var isDl = t.indexOf("\u062A\u0646\u0632\u064A\u0644 PPTX") >= 0 || t.indexOf("Download PPTX") >= 0;
    var isSave = t.indexOf("\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0643\u062A\u0628\u0629") >= 0 || t.indexOf("Save to library") >= 0;
    if (!isDl && !isSave) return;
    if (busy) {
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    setBusy(true, b);
    if (isSave) {
      var n = 0, iv = setInterval(function() {
        n++;
        var done = document.querySelector('a[href^="#/library/doc/"]');
        if (done || n > 240) {
          clearInterval(iv);
          setBusy(false, b);
        }
      }, 500);
    }
  }, true);
  function showBar(file) {
    var old = document.getElementById("apex-ppt-save-bar");
    if (old) old.remove();
    var bar = document.createElement("div");
    bar.id = "apex-ppt-save-bar";
    bar.setAttribute("role", "alert");
    bar.setAttribute("aria-live", "polite");
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;background:#0f2a1d;color:#fff;border:2px solid #2ecc71;border-radius:16px;padding:14px;box-shadow:0 8px 32px rgba(0,0,0,.45);font-family:inherit";
    var title = document.createElement("div");
    title.style.cssText = "font-weight:700;margin-bottom:4px;word-break:break-all";
    title.textContent = "\u2705 " + L("\u0627\u0644\u0645\u0644\u0641 \u062C\u0627\u0647\u0632 \u0644\u0644\u062D\u0641\u0638: ", "File ready to save: ") + file.name;
    var sub = document.createElement("div");
    sub.style.cssText = "opacity:.85;margin-bottom:10px";
    sub.textContent = mb(file.size) + " \xB7 " + L("\u0627\u0636\u063A\u0637 \u0632\u0631 \u0627\u0644\u062D\u0641\u0638 \u0648\u0627\u062E\u062A\u0631 \xAB\u062D\u0641\u0638 \u0641\u064A \u0627\u0644\u0645\u0644\u0641\u0627\u062A\xBB \u0623\u0648 \u0627\u0644\u062A\u0646\u0632\u064A\u0644\u0627\u062A.", "Tap save and choose \u201CSave to Files\u201D or Downloads.");
    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px;flex-wrap:wrap";
    function mkBtn(label, primary) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = label;
      btn.style.cssText = "min-height:56px;flex:1 1 140px;border-radius:12px;border:0;font-size:17px;font-weight:700;cursor:pointer;" + (primary ? "background:#2ecc71;color:#06281a" : "background:#ffffff;color:#0f2a1d");
      return btn;
    }
    var shareBtn = mkBtn("\u{1F4BE} " + L("\u062D\u0641\u0638 / \u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0645\u0644\u0641", "Save / share file"), true);
    shareBtn.onclick = async function() {
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: file.name });
          sub.textContent = "\u2705 " + L("\u062A\u0645 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0645\u0644\u0641 \u0644\u0644\u062D\u0641\u0638: ", "Sent to save: ") + file.name + " \xB7 " + mb(file.size);
          return;
        }
        throw new Error("no-share");
      } catch (e) {
        if (e && e.name === "AbortError") return;
        directDownload(file);
      }
    };
    var dlBtn = mkBtn("\u2B07 " + L("\u062A\u0646\u0632\u064A\u0644 \u0645\u0628\u0627\u0634\u0631", "Direct download"), false);
    dlBtn.onclick = function() {
      directDownload(file);
    };
    var closeBtn = mkBtn("\u2715", false);
    closeBtn.style.flex = "0 0 56px";
    closeBtn.setAttribute("aria-label", L("\u0625\u063A\u0644\u0627\u0642", "Close"));
    closeBtn.onclick = function() {
      bar.remove();
    };
    row.append(shareBtn, dlBtn, closeBtn);
    bar.append(title, sub, row);
    document.body.appendChild(bar);
    shareBtn.focus({ preventScroll: true });
  }
  function directDownload(file) {
    var url = URL.createObjectURL(file);
    var a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.style.display = "none";
    document.body.appendChild(a);
    nativeAnchorClick.call(a);
    setTimeout(function() {
      a.remove();
      URL.revokeObjectURL(url);
    }, 6e4);
  }
  var nativeAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    var href = this.href || "", name = this.download || "";
    var isBlob = href.indexOf("blob:") === 0;
    var isPptx = /\.pptx$/i.test(name);
    if (isBlob && (isPptx || name)) {
      var self = this;
      fetch(href).then(function(r) {
        return r.blob();
      }).then(function(blob) {
        var type = blob.type || "";
        if (!isPptx && type.indexOf("presentationml") < 0) {
          nativeAnchorClick.call(self);
          return;
        }
        var fname = isPptx ? name : (name || "slides") + ".pptx";
        var file = new File([blob], fname, { type: type || PPTX_MIME });
        setBusy(false, null);
        showBar(file);
      }).catch(function() {
        setBusy(false, null);
        nativeAnchorClick.call(self);
      });
      return;
    }
    return nativeAnchorClick.call(this);
  };
  window.ApexPptSaveFix = { showBar, version: "5.272" };
})();
(function() {
  "use strict";
  if (window.__apexV5273) return;
  window.__apexV5273 = 1;
  function go(r) {
    location.hash = "#/" + r;
  }
  function mk(id, label, fn) {
    var b = document.createElement("button");
    b.id = id;
    b.type = "button";
    b.textContent = label;
    b.setAttribute("aria-label", label);
    b.style.cssText = "min-height:48px;min-width:48px";
    b.onclick = fn;
    return b;
  }
  function tick() {
    var bn = document.getElementById("bottomnav");
    if (bn && !document.getElementById("ax273-run")) {
      var r = mk("ax273-run", "\u{1F3AE} APEX RUN", function() {
        if (window.apexRunOpen) window.apexRunOpen();
        else go("stats");
      });
      r.className = "run-launch";
      bn.insertBefore(r, bn.lastElementChild);
    }
    if (/[?&]hub=1/.test(location.search) && !sessionStorage.getItem("ax273hub")) {
      sessionStorage.setItem("ax273hub", "1");
      go("home");
    }
  }
  setInterval(tick, 800);
  tick();
})();
