/* APEX Bridge v5.140 — «لوحة مساعد زولاي» (Phase 1).
   Zolai (Muse) is the brain outside the app; APEX is the face + data + tools.
   Read tools run locally over real APEX data. Writes happen ONLY as proposals
   that Fariss approves with «طبّق». Replies are data, never commands: all
   reply text is rendered with textContent. The local Gemini assistant is
   labeled «مساعد محلي» and never claims to be Zolai.
   Transport (Phase 1): WhatsApp deep link out, ⟦APEX⟧{json} paste import in.
   No tokens/keys in this file. Bridge failures never break the app. */
(function () {
  'use strict';

  /* ================= pure helpers (unit-testable) ================= */
  var DAY = 86400000;
  function uid(p) {
    var r = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    return (p || 'id') + '_' + r;
  }
  function stripHtml(s) {
    return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }
  function ymdOf(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function byteLen(s) { return new TextEncoder().encode(s).length; }

  /* Extract the first balanced JSON object after ⟦APEX⟧ (or a bare object). */
  function extractEnvelope(text) {
    var s = String(text || '');
    var i = s.indexOf('⟦APEX⟧');
    var start = i >= 0 ? s.indexOf('{', i) : s.indexOf('{');
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false;
    for (var j = start; j < s.length; j++) {
      var c = s[j];
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) {
        try { return JSON.parse(s.slice(start, j + 1)); } catch (e) { return null; }
      } }
    }
    return null;
  }

  function validateEnvelope(env) {
    if (!env || typeof env !== 'object') return 'الرد ليس JSON صالحًا';
    if (env.v !== 1) return 'إصدار مغلف غير مدعوم';
    if (env.from !== 'zolai' && env.from !== 'local') return 'مصدر رد غير معروف';
    if (typeof env.text !== 'string') return 'نص الرد مفقود';
    if (env.proposals != null && !Array.isArray(env.proposals)) return 'المقترحات ليست قائمة';
    return null;
  }

  /* ---- proposal validation (strict caps; returns {ok,reason?,data?}) ---- */
  function validateCards(p) {
    if (!p || !Array.isArray(p.cards) || !p.cards.length) return { ok: false, reason: 'لا بطاقات في المقترح' };
    var trimmed = p.cards.length > 50;
    var items = [], dropped = 0;
    p.cards.slice(0, 50).forEach(function (c) {
      var front = clip(stripHtml(c && c.front), 300), back = clip(stripHtml(c && c.back), 600);
      if (!front || !back) { dropped++; return; }
      items.push({ front: front, back: back });
    });
    if (!items.length) return { ok: false, reason: 'كل البطاقات ناقصة (وجه/ظهر)' };
    return { ok: true, data: { deck: clip(stripHtml(p.deck || 'من زولاي'), 40) || 'من زولاي', cards: items, trimmed: trimmed, dropped: dropped } };
  }
  function validateExam(p) {
    if (!p || !Array.isArray(p.items) || !p.items.length) return { ok: false, reason: 'لا أسئلة في مقترح الامتحان' };
    if (p.items.length > 40) return { ok: false, reason: 'الامتحان يتجاوز 40 سؤالًا (' + p.items.length + ')' };
    var items = [];
    for (var i = 0; i < p.items.length; i++) {
      var q = p.items[i] || {};
      var text = clip(stripHtml(q.q || q.text), 500);
      var opts = Array.isArray(q.options) ? q.options.map(function (o) { return clip(stripHtml(o), 200); }) : [];
      var ai = q.answer_idx != null ? q.answer_idx : q.correct;
      if (!text) return { ok: false, reason: 'سؤال ' + (i + 1) + ' بلا نص' };
      if (opts.length !== 4 || opts.some(function (o) { return !o; })) return { ok: false, reason: 'سؤال ' + (i + 1) + ' يجب أن يكون له 4 خيارات ممتلئة' };
      if (!Number.isInteger(ai) || ai < 0 || ai > 3) return { ok: false, reason: 'سؤال ' + (i + 1) + ' مؤشر إجابته غير صالح' };
      items.push({ text: text, options: opts, correct: ai, explanation: clip(stripHtml(q.explanation || ''), 600) });
    }
    return { ok: true, data: { title: clip(stripHtml(p.title || 'امتحان من زولاي'), 80) || 'امتحان من زولاي', subjectId: typeof p.subjectId === 'string' ? p.subjectId : '', items: items } };
  }
  var PLAN_TYPES = { cards: 'مراجعة بطاقات', mcq: 'أسئلة اختيار من متعدد', read: 'قراءة ومذاكرة' };
  function validatePlan(p, todayYmd) {
    if (!p || !Array.isArray(p.days) || !p.days.length) return { ok: false, reason: 'لا أيام في مقترح الخطة' };
    if (p.days.length > 14) return { ok: false, reason: 'الخطة تتجاوز 14 يومًا' };
    var days = [];
    for (var i = 0; i < p.days.length; i++) {
      var d = p.days[i] || {};
      var date = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : null;
      if (!date && Number.isInteger(d.offset) && d.offset >= 0 && d.offset <= 13) {
        date = ymdOf(new Date(todayYmd + 'T00:00:00').getTime() + d.offset * DAY);
      }
      if (!date) return { ok: false, reason: 'يوم ' + (i + 1) + ' بلا تاريخ صالح' };
      var blocks = Array.isArray(d.blocks) ? d.blocks : [];
      if (!blocks.length || blocks.length > 8) return { ok: false, reason: 'يوم ' + (i + 1) + ' يجب أن يكون 1–8 بلوكات' };
      var bs = [];
      for (var j = 0; j < blocks.length; j++) {
        var b = blocks[j] || {};
        if (!PLAN_TYPES[b.type]) return { ok: false, reason: 'بلوك بنوع غير معروف: ' + String(b.type) };
        var min = Number(b.min);
        if (!Number.isFinite(min) || min < 5 || min > 180) return { ok: false, reason: 'مدة بلوك غير صالحة (5–180 دقيقة)' };
        bs.push({ type: b.type, min: Math.round(min), topic: clip(stripHtml(b.topic || ''), 80) });
      }
      days.push({ date: date, blocks: bs });
    }
    return { ok: true, data: { days: days } };
  }
  function validateProposal(p, todayYmd) {
    if (!p || typeof p !== 'object') return { ok: false, reason: 'مقترح غير صالح' };
    if (p.type === 'create_cards') { var r1 = validateCards(p); return r1.ok ? { ok: true, type: p.type, data: r1.data } : r1; }
    if (p.type === 'create_exam') { var r2 = validateExam(p); return r2.ok ? { ok: true, type: p.type, data: r2.data } : r2; }
    if (p.type === 'set_plan') { var r3 = validatePlan(p, todayYmd || ymdOf(Date.now())); return r3.ok ? { ok: true, type: p.type, data: r3.data } : r3; }
    return { ok: false, reason: 'نوع مقترح غير معروف: ' + String(p.type) };
  }

  /* WhatsApp transport decision (pure): returns {mode:'link'|'clipboard', url, text} */
  function waPlan(number, fullText) {
    var num = String(number || '').replace(/[^\d]/g, '');
    var text = String(fullText || '');
    if (num && text.length <= 1800) {
      return { mode: 'link', url: 'https://wa.me/' + num + '?text=' + encodeURIComponent(text), text: text };
    }
    return { mode: 'clipboard', url: num ? 'https://wa.me/' + num : 'https://wa.me/', text: text };
  }

  function buildEnvelope(text, ctx) {
    return { v: 1, id: uid('msg'), ts: Date.now(), from: 'fariss', type: 'ask', text: clip(String(text || ''), 4000), ctx: ctx || null, proposals: [], status: 'queued' };
  }
  function envelopeToWhatsAppText(env) {
    var lines = ['رسالة من APEX إلى زولاي:', env.text];
    if (env.ctx) lines.push('', 'ملخص مذاكرتي مرفق في المغلف أدناه.');
    lines.push('', '⟦APEX⟧' + JSON.stringify(env));
    return lines.join('\n');
  }

  /* Snapshot shaping with hard byte cap (pure; data supplied by adapter). */
  function shapeSnapshot(raw) {
    var snap = {
      due: raw.due || 0,
      dueTop15: (raw.dueTop || []).slice(0, 15).map(function (c) { return { f: clip(stripHtml(c.front), 60), d: clip(c.deck || '', 30) }; }),
      weak: (raw.weak || []).slice(0, 5).map(function (w) { return { t: clip(w.topic || '', 40), acc: Math.round((w.acc || 0) * 100), n: w.n || 0 }; }),
      mistakes15: (raw.mistakes || []).slice(0, 15).map(function (m) { return { q: clip(stripHtml(m.q), 80) }; }),
      stats7: raw.stats7 || {},
      nextExam: raw.nextExam || null
    };
    while (byteLen(JSON.stringify(snap)) > 4096) {
      if (snap.dueTop15.length > 3) snap.dueTop15.pop();
      else if (snap.mistakes15.length > 3) snap.mistakes15.pop();
      else if (snap.weak.length > 2) snap.weak.pop();
      else break;
    }
    return snap;
  }

  var Pure = { uid: uid, stripHtml: stripHtml, clip: clip, ymdOf: ymdOf, extractEnvelope: extractEnvelope,
    validateEnvelope: validateEnvelope, validateProposal: validateProposal, waPlan: waPlan,
    buildEnvelope: buildEnvelope, envelopeToWhatsAppText: envelopeToWhatsAppText, shapeSnapshot: shapeSnapshot };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Pure; return; }

  /* ================= browser layer ================= */
  var BRIDGE_DB = 'apex-bridge', APP_DB = 'fariss-uni';
  function idbOpen(name, version, upgrade) {
    return new Promise(function (res, rej) {
      var r = version ? indexedDB.open(name, version) : indexedDB.open(name);
      if (upgrade) r.onupgradeneeded = function () { upgrade(r.result); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function storeAll(db, store) {
    return new Promise(function (res, rej) {
      if (!db.objectStoreNames.contains(store)) { res([]); return; }
      var rq = db.transaction(store, 'readonly').objectStore(store).getAll();
      rq.onsuccess = function () { res(rq.result || []); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  var _bdb = null;
  function bridgeDb() {
    if (_bdb) return Promise.resolve(_bdb);
    return idbOpen(BRIDGE_DB, 1, function (db) {
      if (!db.objectStoreNames.contains('apex_bridge')) db.createObjectStore('apex_bridge', { keyPath: 'id' });
    }).then(function (db) { _bdb = db; return db; });
  }
  function bPut(rec) {
    return bridgeDb().then(function (db) {
      return new Promise(function (res, rej) {
        var rq = db.transaction('apex_bridge', 'readwrite').objectStore('apex_bridge').put(rec);
        rq.onsuccess = function () { res(rec); }; rq.onerror = function () { rej(rq.error); };
      });
    });
  }
  function bAll() { return bridgeDb().then(function (db) { return storeAll(db, 'apex_bridge'); }); }

  /* ---- read adapter over real APEX data ---- */
  var _adb = null, _deckCache = null;
  function appDb() { if (_adb) return Promise.resolve(_adb); return idbOpen(APP_DB).then(function (db) { _adb = db; db.onversionchange = function () { _adb = null; }; return db; }); }
  function loadApp() {
    return appDb().then(function (db) {
      return Promise.all(['cards', 'decks', 'reviews', 'attempts', 'questions', 'tasks', 'exams', 'subjects'].map(function (s) { return storeAll(db, s); }))
        .then(function (r) { return { cards: r[0], decks: r[1], reviews: r[2], attempts: r[3], questions: r[4], tasks: r[5], exams: r[6], subjects: r[7] }; });
    });
  }
  function dueCards(data, now) {
    return data.cards.filter(function (c) { return !c.suspended && (c.due || 0) <= now; })
      .sort(function (a, b) { return (a.due || 0) - (b.due || 0); });
  }
  /* Fast path: 'due' index cursor (no full-store scan). Falls back to scan. */
  function dueQuery(limit, topic) {
    return appDb().then(function (db) {
      var decksP = _deckCache ? Promise.resolve(_deckCache) : storeAll(db, 'decks').then(function (ds) { _deckCache = ds; return ds; });
      return decksP.then(function (decks) {
        var deckName = {}; decks.forEach(function (x) { deckName[x.id] = x.name; });
        var now = Date.now();
        return new Promise(function (res, rej) {
          var os = db.transaction('cards', 'readonly').objectStore('cards');
          var out = [], count = 0;
          var finish = function () { res({ items: out, count: count, deckName: deckName }); };
          try {
            var idx = os.index('due');
            var range = IDBKeyRange.upperBound(now);
            var crq = idx.count(range);
            crq.onsuccess = function () { count = crq.result || 0; };
            var scanned = 0;
            var rq = idx.openCursor(range);
            rq.onsuccess = function () {
              var cur = rq.result;
              if (!cur || out.length >= limit || scanned >= 3000) { finish(); return; }
              scanned++;
              var c = cur.value;
              if (!c.suspended && (!topic || (deckName[c.deckId] || '').indexOf(topic) >= 0 || stripHtml(c.fields && c.fields.front).indexOf(topic) >= 0)) out.push(c);
              cur.continue();
            };
            rq.onerror = function () { rej(rq.error); };
          } catch (e) { rej(e); }
        });
      });
    });
  }
  var APEX = {
    get_due_cards: function (limit, topic) {
      limit = Math.min(50, Math.max(1, limit || 50));
      return dueQuery(limit, topic).then(function (r) {
        return r.items.map(function (c) {
          return { id: c.id, front: clip(stripHtml(c.fields && c.fields.front), 160), deck: r.deckName[c.deckId] || '', due: c.due || 0, state: c.state || '' };
        });
      }).catch(function () {
        return loadApp().then(function (d) {
          var deckName = {}; d.decks.forEach(function (x) { deckName[x.id] = x.name; });
          return dueCards(d, Date.now()).slice(0, limit).map(function (c) {
            return { id: c.id, front: clip(stripHtml(c.fields && c.fields.front), 160), deck: deckName[c.deckId] || '', due: c.due || 0, state: c.state || '' };
          });
        });
      });
    },
    get_mistakes: function (days, limit) {
      days = days || 14; limit = Math.min(50, limit || 50);
      var since = Date.now() - days * DAY;
      return appDb().then(function (db) { return storeAll(db, 'attempts'); }).then(function (attempts) {
        var d = { attempts: attempts };
        var out = [];
        d.attempts.filter(function (a) { return a.ts >= since; }).sort(function (a, b) { return b.ts - a.ts; }).forEach(function (a) {
          var snap = {}; (a.snapshot || []).forEach(function (q) { snap[q.id] = q; });
          (a.detail || []).forEach(function (x) {
            if (x && x.correct === false && out.length < limit) {
              var q = snap[x.qid] || {};
              out.push({ qid: x.qid, q: clip(stripHtml(q.text || ''), 200), ts: a.ts, subjectId: q.subjectId || a.subjectId || '' });
            }
          });
        });
        return out;
      });
    },
    get_stats: function (days) {
      days = days || 7;
      var since = Date.now() - days * DAY;
      return appDb().then(function (db) {
        return Promise.all([storeAll(db, 'reviews'), storeAll(db, 'attempts'), storeAll(db, 'tasks')])
          .then(function (r) { return { reviews: r[0], attempts: r[1], tasks: r[2] }; });
      }).then(function (d) {
        var revs = d.reviews.filter(function (r) { return r.ts >= since; });
        var atts = d.attempts.filter(function (a) { return a.ts >= since; });
        var avg = atts.length ? Math.round(100 * atts.reduce(function (s, a) { return s + (a.total ? a.score / a.total : 0); }, 0) / atts.length) : null;
        var today = ymdOf(Date.now());
        var tasksWindow = d.tasks.filter(function (k) { return k.date >= ymdOf(since) && k.date <= today; });
        return { days: days, reviews: revs.length, attempts: atts.length, avgScorePct: avg,
          tasksDone: tasksWindow.filter(function (k) { return k.done; }).length, tasksTotal: tasksWindow.length };
      });
    },
    snapshot: function () {
      return Promise.all([appDb().then(function (db) {
        return Promise.all(['attempts', 'subjects', 'exams'].map(function (s) { return storeAll(db, s); }))
          .then(function (r) { return { attempts: r[0], subjects: r[1], exams: r[2] }; });
      }), dueQuery(15), APEX.get_mistakes(14, 15), APEX.get_stats(7)]).then(function (r) {
        var d = r[0], now = Date.now();
        var deckName = r[1].deckName;
        var subjName = {}; d.subjects.forEach(function (s) { subjName[s.id] = s.name; });
        var due = r[1].items; var dueCount = r[1].count;
        var bySubj = {};
        d.attempts.forEach(function (a) {
          var snap = {}; (a.snapshot || []).forEach(function (q) { snap[q.id] = q; });
          (a.detail || []).forEach(function (x) {
            var sid = (snap[x.qid] && snap[x.qid].subjectId) || a.subjectId || '';
            if (!sid) return;
            var b = bySubj[sid] || (bySubj[sid] = { ok: 0, n: 0 });
            b.n++; if (x.correct) b.ok++;
          });
        });
        var weak = Object.keys(bySubj).filter(function (k) { return bySubj[k].n >= 3; })
          .map(function (k) { return { topic: subjName[k] || k, acc: bySubj[k].ok / bySubj[k].n, n: bySubj[k].n }; })
          .sort(function (a, b) { return a.acc - b.acc; });
        var today = ymdOf(now);
        var upcoming = d.exams.filter(function (e) { return e.date && e.date >= today; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
        var nextExam = upcoming.length ? { title: clip(upcoming[0].title || '', 60), date: upcoming[0].date,
          days: Math.round((new Date(upcoming[0].date + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / DAY) } : null;
        return shapeSnapshot({ due: dueCount,
          dueTop: due.map(function (c) { return { front: c.fields && c.fields.front, deck: deckName[c.deckId] || '' }; }),
          weak: weak, mistakes: r[2], stats7: r[3], nextExam: nextExam });
      });
    }
  };

  /* ---- proposal application (single transaction per proposal) ---- */
  function applyProposal(validated) {
    return appDb().then(function (db) {
      var now = Date.now();
      if (validated.type === 'create_cards') {
        return storeAll(db, 'decks').then(function (decks) {
          var deck = decks.filter(function (x) { return x.name === validated.data.deck && !x.parentId; })[0];
          return new Promise(function (res, rej) {
            var tx = db.transaction(['decks', 'cards'], 'readwrite');
            var deckId = deck ? deck.id : uid('deck');
            if (!deck) tx.objectStore('decks').put({ id: deckId, name: validated.data.deck, parentId: null, created: now, updated: now });
            validated.data.cards.forEach(function (c) {
              tx.objectStore('cards').put({ id: uid('card'), deckId: deckId, noteId: uid('note'), guid: uid('g').slice(2), ord: 0, type: 'basic',
                fields: { front: c.front, back: c.back, extra: '' }, tags: ['zolai'], state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0, created: now, updated: now });
            });
            tx.oncomplete = function () { _deckCache = null; res('أُضيفت ' + validated.data.cards.length + ' بطاقة إلى «' + validated.data.deck + '»'); };
            tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
          });
        });
      }
      if (validated.type === 'create_exam') {
        return new Promise(function (res, rej) {
          var tx = db.transaction(['questions', 'exams'], 'readwrite');
          var qids = [];
          validated.data.items.forEach(function (q) {
            var id = uid('q'); qids.push(id);
            tx.objectStore('questions').put({ id: id, type: 'mcq', text: q.text, options: q.options, correct: q.correct, answers: [],
              explanation: q.explanation, difficulty: 'medium', subjectId: validated.data.subjectId || '', created: now, updated: now });
          });
          tx.objectStore('exams').put({ id: uid('exam'), title: validated.data.title, subjectId: validated.data.subjectId || '', mode: 'random',
            count: qids.length, difficulty: 'any', minutes: Math.max(5, qids.length * 2), questionIds: qids, shuffleOptions: true, created: now, updated: now });
          tx.oncomplete = function () { res('أُنشئ امتحان «' + validated.data.title + '» (' + qids.length + ' سؤالًا)'); };
          tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
        });
      }
      if (validated.type === 'set_plan') {
        return new Promise(function (res, rej) {
          var tx = db.transaction(['tasks'], 'readwrite'); var n = 0;
          validated.data.days.forEach(function (d) {
            d.blocks.forEach(function (b) {
              tx.objectStore('tasks').put({ id: uid('task'), title: PLAN_TYPES[b.type] + (b.topic ? ' — ' + b.topic : ''), date: d.date, deadline: '', start: '', end: '',
                duration: b.min, priority: 'high', subjectId: null, documentId: null, documentName: '', section: '', target: '', repeat: 'none', repeatUntil: '', done: false, created: now, updated: now });
              n++;
            });
          });
          tx.oncomplete = function () { res('أُضيفت ' + n + ' مهمة إلى المخطط'); };
          tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error || new Error('aborted')); };
        });
      }
      return Promise.reject(new Error('نوع غير مدعوم'));
    });
  }

  /* ---- local Gemini assistant («مساعد محلي» — NOT Zolai) ---- */
  var LOCAL_SYS = 'أنت «مساعد محلي» داخل تطبيق APEX 27 لطالب طب سوداني (جامعة سنار، مقرره القادم الموسكلو). لست زولاي ولا تدّعي ذلك. ' +
    'تعرف فقط ملخص المذاكرة المرفق وأدوات القراءة المتاحة؛ لا تخترع أرقامًا. رد بالعربية (والمصطلحات الطبية بالإنجليزية بين قوسين) في ≤120 كلمة ما لم يُطلب تفصيل. ' +
    'ركّز على المذاكرة فقط. إذا طلب المستخدم إنشاء بطاقات/امتحان/خطة، أعد في نهاية ردك سطرًا بصيغة ⟦APEX⟧{"v":1,"from":"local","text":"...","proposals":[...]} ' +
    'حيث proposals من الأنواع: create_cards {deck,cards:[{front,back}]} بحد 50، create_exam {title,items:[{q,options[4],answer_idx,explanation}]} بحد 40، set_plan {days:[{offset,blocks:[{type:cards|mcq|read,min,topic}]}]} بحد 14 يومًا. ' +
    'للمهام الثقيلة أو ما يحتاج ذاكرة زولاي، اقترح «اسأل زولاي» واكتب رسالة جاهزة من 3 أسطر.';
  function geminiKey() { try { return localStorage.getItem('fariss_ai_key_gemini') || ''; } catch (e) { return ''; } }
  function geminiModel() { try { return localStorage.getItem('fariss_ai_model_gemini') || 'gemini-2.5-flash'; } catch (e) { return 'gemini-2.5-flash'; } }
  var FN_DECLS = [
    { name: 'get_due_cards', description: 'البطاقات المستحقة الآن (حتى 50)', parameters: { type: 'OBJECT', properties: { limit: { type: 'INTEGER' }, topic: { type: 'STRING' } } } },
    { name: 'get_mistakes', description: 'أخطاء الامتحانات الأخيرة', parameters: { type: 'OBJECT', properties: { days: { type: 'INTEGER' }, limit: { type: 'INTEGER' } } } },
    { name: 'get_stats', description: 'إحصاءات المذاكرة', parameters: { type: 'OBJECT', properties: { days: { type: 'INTEGER' } } } }
  ];
  function localAsk(question) {
    var key = String(geminiKey()).replace(/[^\x21-\x7E]/g, '');
    if (!key) return Promise.reject(new Error('لا مفتاح Gemini محفوظ. أضفه من إعدادات الذكاء الاصطناعي، أو استخدم «إرسال لزولاي».'));
    var model = geminiModel();
    return APEX.snapshot().then(function (snap) {
      var contents = [{ role: 'user', parts: [{ text: 'ملخص مذاكرتي: ' + JSON.stringify(snap) + '\n\nسؤالي: ' + question }] }];
      var rounds = 0;
      function step() {
        var body = { systemInstruction: { parts: [{ text: LOCAL_SYS }] }, contents: contents,
          tools: [{ functionDeclarations: FN_DECLS }],
          generationConfig: { maxOutputTokens: 2048, temperature: 0.4 } };
        return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
          { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body) })
          .then(function (res) {
            if (!res.ok) return res.text().then(function (t) { throw new Error('Gemini HTTP ' + res.status + ': ' + t.slice(0, 160)); });
            return res.json();
          })
          .then(function (j) {
            var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
            var calls = parts.filter(function (p) { return p.functionCall; });
            if (calls.length && rounds < 3) {
              rounds++;
              contents.push({ role: 'model', parts: parts });
              return Promise.all(calls.map(function (p) {
                var a = p.functionCall.args || {};
                var fn = APEX[p.functionCall.name];
                var p2 = fn ? fn(a.limit || a.days, a.topic || a.limit) : Promise.resolve({ error: 'unknown tool' });
                if (p.functionCall.name === 'get_mistakes') p2 = APEX.get_mistakes(a.days, a.limit);
                if (p.functionCall.name === 'get_stats') p2 = APEX.get_stats(a.days);
                return p2.then(function (out) { return { functionResponse: { name: p.functionCall.name, response: { result: out } } }; })
                  .catch(function (e) { return { functionResponse: { name: p.functionCall.name, response: { error: String(e && e.message || e) } } }; });
              })).then(function (resps) { contents.push({ role: 'user', parts: resps }); return step(); });
            }
            var text = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('');
            if (!text) throw new Error('رد فارغ من Gemini');
            return text;
          });
      }
      return step();
    });
  }

  /* ================= UI ================= */
  var css = '.zb-fab{position:fixed;inset-inline-end:14px;bottom:86px;z-index:9998;background:#6948CC;color:#fff;border:0;border-radius:99px;padding:12px 16px;font-weight:800;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer;font-family:inherit}' +
    '.zb-badge{background:#F5B544;color:#172554;border-radius:99px;padding:1px 8px;margin-inline-start:6px;font-size:.8rem}' +
    '.zb-panel{position:fixed;inset:0;z-index:9999;background:rgba(10,16,32,.55);display:none}' +
    '.zb-panel.open{display:block}' +
    '.zb-sheet{position:absolute;inset-inline:0;bottom:0;top:6%;background:var(--surface,#fff);color:var(--text,#172554);border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden}' +
    '.zb-head{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--border,#e5e7eb)}' +
    '.zb-body{flex:1;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}' +
    '.zb-card{border:1px solid var(--border,#e5e7eb);border-radius:14px;padding:12px;background:var(--surface2,#f8f9ff)}' +
    '.zb-msg{max-width:88%;padding:10px 12px;border-radius:14px;white-space:pre-wrap;word-break:break-word}' +
    '.zb-me{align-self:flex-start;background:#6948CC;color:#fff}.zb-zolai{align-self:flex-end;background:var(--surface2,#eef)}' +
    '.zb-local{align-self:flex-end;background:#FFF7E0;color:#5b4a00;border:1px dashed #F5B544}' +
    '.zb-st{font-size:.75rem;opacity:.8;margin-top:4px}' +
    '.zb-row{display:flex;gap:8px;padding:10px 14px;border-top:1px solid var(--border,#e5e7eb);flex-wrap:wrap}' +
    '.zb-row textarea{flex:1;min-width:180px;min-height:44px;border-radius:12px;border:1px solid var(--border,#ccc);padding:10px;font-family:inherit}' +
    '.zb-btn{background:#6948CC;color:#fff;border:0;border-radius:12px;padding:10px 14px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '.zb-btn.ghost{background:transparent;color:var(--text,#172554);border:1px solid var(--border,#ccc)}' +
    '.zb-prop{border:1px solid #6948CC;border-radius:14px;padding:12px;background:var(--surface,#fff)}' +
    '.zb-prop pre{white-space:pre-wrap;max-height:180px;overflow:auto;font-size:.85rem}' +
    '.zb-set{display:none;gap:8px;flex-wrap:wrap;align-items:center}.zb-set.open{display:flex}' +
    '.zb-set input{border:1px solid var(--border,#ccc);border-radius:10px;padding:8px;font-family:inherit}';
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var ui = {};
  var state = { waNumber: '', attach: true, messages: [], proposals: [] };

  function saveMeta() { return bPut({ id: 'meta', kind: 'meta', waNumber: state.waNumber, attach: state.attach }); }
  function loadState() {
    return bAll().then(function (rows) {
      var meta = rows.filter(function (r) { return r.id === 'meta'; })[0];
      if (meta) { state.waNumber = meta.waNumber || ''; state.attach = meta.attach !== false; }
      state.messages = rows.filter(function (r) { return r.kind === 'msg'; }).sort(function (a, b) { return a.ts - b.ts; });
      state.proposals = rows.filter(function (r) { return r.kind === 'proposal' && r.status === 'pending'; });
      updateBadge();
    }).catch(function () { /* bridge storage unavailable: panel still works in-memory */ });
  }
  function queuedCount() { return state.messages.filter(function (m) { return m.status === 'queued'; }).length; }
  function updateBadge() {
    if (!ui.badge) return;
    var n = queuedCount();
    ui.badge.textContent = n ? 'بالانتظار (' + n + ')' : '';
    ui.badge.style.display = n ? '' : 'none';
  }
  function addMsg(rec) {
    state.messages.push(rec);
    bPut(rec).catch(function () {});
    renderMessages(); updateBadge();
  }
  function setStatus(id, status) {
    var m = state.messages.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    m.status = status; bPut(m).catch(function () {});
    renderMessages(); updateBadge();
  }

  function renderMessages() {
    if (!ui.list) return;
    ui.list.textContent = '';
    state.messages.slice(-60).forEach(function (m) {
      var wrap = el('div', 'zb-msg ' + (m.from === 'fariss' ? 'zb-me' : (m.from === 'local' ? 'zb-local' : 'zb-zolai')));
      var head = el('div', null, m.from === 'fariss' ? 'أنت' : (m.from === 'local' ? 'مساعد محلي (ليس زولاي)' : 'زولاي'));
      head.style.fontWeight = '800'; head.style.fontSize = '.8rem';
      wrap.append(head, el('div', null, m.text || ''));
      var st = { queued: 'بالانتظار — ستُرسل عند توفر الاتصال', sent: 'أُرسلت إلى زولاي', answered: 'تم الرد', local: 'رد محلي فوري' }[m.status] || m.status || '';
      wrap.append(el('div', 'zb-st', st));
      ui.list.append(wrap);
    });
    state.proposals.forEach(function (p) { ui.list.append(proposalCard(p)); });
    ui.body.scrollTop = ui.body.scrollHeight;
  }
  function proposalCard(p) {
    var card = el('div', 'zb-prop');
    var v = validateProposal(p.proposal, ymdOf(Date.now()));
    var titles = { create_cards: 'مقترح: بطاقات جديدة', create_exam: 'مقترح: امتحان جديد', set_plan: 'مقترح: خطة مذاكرة' };
    card.append(el('b', null, titles[p.proposal && p.proposal.type] || 'مقترح'));
    if (!v.ok) {
      card.append(el('div', 'zb-st', 'مرفوض: ' + v.reason));
    } else {
      var pre = el('pre', null, previewText(v));
      card.append(pre);
      var row = el('div', 'zb-row');
      var apply = el('button', 'zb-btn', 'طبّق');
      var drop = el('button', 'zb-btn ghost', 'تجاهل');
      apply.onclick = function () {
        apply.disabled = true;
        applyProposal(v).then(function (msg) {
          p.status = 'applied'; bPut(p).catch(function () {});
          state.proposals = state.proposals.filter(function (x) { return x.id !== p.id; });
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'zolai', text: '✔ ' + msg, status: 'answered' });
        }).catch(function (e) {
          apply.disabled = false;
          addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'zolai', text: 'فشل التطبيق: ' + (e && e.message || e), status: 'answered' });
        });
      };
      drop.onclick = function () {
        p.status = 'dropped'; bPut(p).catch(function () {});
        state.proposals = state.proposals.filter(function (x) { return x.id !== p.id; });
        renderMessages();
      };
      row.append(apply, drop); card.append(row);
    }
    return card;
  }
  function previewText(v) {
    if (v.type === 'create_cards') {
      return 'المجموعة: ' + v.data.deck + ' — ' + v.data.cards.length + ' بطاقة' + (v.data.trimmed ? ' (قُصّت إلى 50)' : '') + (v.data.dropped ? ' — حُذفت ' + v.data.dropped + ' ناقصة' : '') +
        '\n' + v.data.cards.slice(0, 5).map(function (c) { return '• ' + c.front + ' ← ' + c.back; }).join('\n');
    }
    if (v.type === 'create_exam') {
      return '«' + v.data.title + '» — ' + v.data.items.length + ' سؤالًا\n' + v.data.items.slice(0, 3).map(function (q, i) { return (i + 1) + '. ' + q.text; }).join('\n');
    }
    return v.data.days.map(function (d) { return d.date + ': ' + d.blocks.map(function (b) { return PLAN_TYPES[b.type] + ' ' + b.min + 'د' + (b.topic ? ' (' + b.topic + ')' : ''); }).join('، '); }).join('\n');
  }

  function renderReport() {
    if (!ui.report) return;
    Promise.all([APEX.snapshot(), appDb().then(function (db) {
      return Promise.all([storeAll(db, 'tasks'), storeAll(db, 'reviews')]).then(function (r) { return { tasks: r[0], reviews: r[1] }; });
    })]).then(function (r) {
      var snap = r[0], d = r[1], now = Date.now(), today = ymdOf(now), yest = ymdOf(now - DAY);
      var estMin = Math.max(1, Math.round(snap.due * 0.4));
      var yTasks = d.tasks.filter(function (k) { return k.date === yest; });
      var yDone = yTasks.filter(function (k) { return k.done; }).length;
      var yRevs = d.reviews.filter(function (x) { return ymdOf(x.ts) === yest; }).length;
      var lines = [];
      lines.push('📋 تقرير اليوم');
      lines.push('بطاقات مستحقة: ' + snap.due + ' (≈' + estMin + ' دقيقة)');
      lines.push('أمس: مهام ' + yDone + '/' + yTasks.length + ' · مراجعات ' + yRevs);
      lines.push('أضعف المواضيع: ' + (snap.weak.length ? snap.weak.map(function (w) { return w.topic + ' ' + w.acc + '%'; }).join(' · ') : 'لا بيانات كافية بعد'));
      lines.push(snap.nextExam ? ('الامتحان القادم: ' + snap.nextExam.title + ' — بعد ' + snap.nextExam.days + ' يوم (' + snap.nextExam.date + ')') : 'لم يُضبط تاريخ امتحان في المخطط بعد');
      var weak1 = snap.weak[0] ? snap.weak[0].topic : 'الموسكلو';
      lines.push('خطة اليوم: ١) مراجعة المستحقة ' + estMin + 'د ٢) أسئلة على ' + weak1 + ' ٢٥د ٣) قراءة/سبورة ٢٠د');
      ui.report.textContent = '';
      lines.forEach(function (l, i) { var p = el(i === 0 ? 'b' : 'div', null, l); ui.report.append(p); });
      var btn = el('button', 'zb-btn', 'ابدأ المراجعة');
      btn.style.marginTop = '8px';
      btn.onclick = function () { closePanel(); location.hash = '#/flashcards'; };
      ui.report.append(btn);
    }).catch(function () { ui.report.textContent = 'تعذّر بناء التقرير المحلي الآن.'; });
  }

  function deliver(env) {
    var plan = waPlan(state.waNumber, envelopeToWhatsAppText(env));
    if (plan.mode === 'link') {
      window.open(plan.url, '_blank');
      setStatus(env.id, 'sent');
      return Promise.resolve('link');
    }
    var done = function () {
      try { window.open(plan.url, '_blank'); } catch (e) { /* popup blocked: text is copied */ }
      setStatus(env.id, 'sent');
      return 'clipboard';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(plan.text).then(done, done);
    }
    return Promise.resolve(done());
  }
  function flushOutbox() {
    if (!navigator.onLine) return Promise.resolve(0);
    var queued = state.messages.filter(function (m) { return m.status === 'queued' && m.envelope; });
    var chain = Promise.resolve();
    queued.forEach(function (m) { chain = chain.then(function () { return deliver(m.envelope); }); });
    return chain.then(function () { return queued.length; });
  }
  function sendToZolai() {
    var text = (ui.input.value || '').trim();
    if (!text) return;
    ui.input.value = '';
    var ctxP = state.attach ? APEX.snapshot().catch(function () { return null; }) : Promise.resolve(null);
    ctxP.then(function (ctx) {
      var env = buildEnvelope(text, ctx);
      var rec = { id: env.id, kind: 'msg', ts: env.ts, from: 'fariss', text: text, status: 'queued', envelope: env };
      addMsg(rec);
      if (navigator.onLine) deliver(env);
      else addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: 'أنت دون اتصال — الرسالة محفوظة وستُرسل عند عودة النت.', status: 'local' });
    });
  }
  function askLocal() {
    var text = (ui.input.value || '').trim();
    if (!text) return;
    ui.input.value = '';
    addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'fariss', text: text, status: 'answered' });
    var wait = { id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: '…يفكر المساعد المحلي', status: 'local' };
    addMsg(wait);
    localAsk(text).then(function (reply) {
      var env = extractEnvelope(reply);
      var clean = reply.replace(/⟦APEX⟧\{[\s\S]*$/, '').trim();
      wait.text = clean || (env && env.text) || reply;
      bPut(wait).catch(function () {});
      if (env && Array.isArray(env.proposals)) ingestProposals(env.proposals);
      renderMessages();
    }).catch(function (e) {
      wait.text = 'تعذّر الرد المحلي: ' + (e && e.message || e) + '\nيمكنك إرسال السؤال لزولاي بدلًا من ذلك.';
      bPut(wait).catch(function () {}); renderMessages();
    });
  }
  function ingestProposals(list) {
    (list || []).slice(0, 5).forEach(function (p) {
      var rec = { id: uid('prop'), kind: 'proposal', ts: Date.now(), status: 'pending', proposal: p };
      state.proposals.push(rec); bPut(rec).catch(function () {});
    });
  }
  function importReplyText(raw) {
    var env = extractEnvelope(raw);
    var err = validateEnvelope(env);
    if (err) { addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: 'تعذّر استيراد الرد: ' + err, status: 'local' }); return; }
    addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: env.from === 'local' ? 'local' : 'zolai', text: env.text, status: 'answered' });
    ingestProposals(env.proposals || []);
    var last = state.messages.filter(function (m) { return m.from === 'fariss' && m.status === 'sent'; }).pop();
    if (last) setStatus(last.id, 'answered');
    renderMessages();
  }
  function importReply() {
    var pasted = (ui.importBox.value || '').trim();
    if (pasted) { ui.importBox.value = ''; importReplyText(pasted); return; }
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) {
        if (t && t.indexOf('⟦APEX⟧') >= 0) importReplyText(t);
        else addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: 'الحافظة لا تحتوي رد ⟦APEX⟧ — الصق الرد في خانة الاستيراد.', status: 'local' });
      }).catch(function () { addMsg({ id: uid('msg'), kind: 'msg', ts: Date.now(), from: 'local', text: 'تعذّرت قراءة الحافظة — الصق الرد يدويًا.', status: 'local' }); });
    }
  }

  function openPanel() {
    ui.panel.classList.add('open');
    renderReport(); renderMessages();
    flushOutbox();
  }
  function closePanel() { ui.panel.classList.remove('open'); }

  function buildUi() {
    var style = el('style'); style.textContent = css; document.head.append(style);
    var fab = el('button', 'zb-fab', 'مساعد زولاي');
    ui.badge = el('span', 'zb-badge', ''); ui.badge.style.display = 'none';
    fab.append(ui.badge);
    fab.onclick = openPanel;
    document.body.append(fab);

    ui.panel = el('div', 'zb-panel');
    var sheet = el('div', 'zb-sheet');
    var head = el('div', 'zb-head');
    head.append(el('b', null, 'مساعد زولاي'));
    var sub = el('span', 'zb-st', 'زولاي يرد عبر واتساب · المساعد المحلي فوري بمفتاحك');
    sub.style.flex = '1'; head.append(sub);
    var setBtn = el('button', 'zb-btn ghost', 'الإعدادات');
    var closeBtn = el('button', 'zb-btn ghost', 'إغلاق');
    closeBtn.onclick = closePanel;
    head.append(setBtn, closeBtn);

    ui.setBox = el('div', 'zb-set');
    ui.setBox.style.padding = '10px 14px';
    var waIn = el('input'); waIn.type = 'tel'; waIn.placeholder = 'رقم واتساب زولاي (دولي)'; waIn.value = state.waNumber || '';
    var waSave = el('button', 'zb-btn', 'حفظ الرقم');
    waSave.onclick = function () { state.waNumber = waIn.value.replace(/[^\d+]/g, ''); saveMeta(); flushOutbox(); };
    var att = el('label');
    var attCb = el('input'); attCb.type = 'checkbox'; attCb.checked = state.attach;
    attCb.onchange = function () { state.attach = attCb.checked; saveMeta(); };
    att.append(attCb, document.createTextNode(' إرفاق ملخص مذاكرتي'));
    ui.setBox.append(waIn, waSave, att);
    setBtn.onclick = function () { ui.setBox.classList.toggle('open'); };

    ui.body = el('div', 'zb-body');
    ui.report = el('div', 'zb-card', '…يُبنى تقرير اليوم');
    ui.list = el('div'); ui.list.style.display = 'flex'; ui.list.style.flexDirection = 'column'; ui.list.style.gap = '10px';
    ui.body.append(ui.report, ui.list);

    var importRow = el('div', 'zb-row');
    ui.importBox = el('textarea'); ui.importBox.placeholder = 'الصق رد زولاي ⟦APEX⟧ هنا (أو اتركه فارغًا للقراءة من الحافظة)';
    ui.importBox.style.minHeight = '38px';
    var impBtn = el('button', 'zb-btn ghost', 'استيراد رد');
    impBtn.onclick = importReply;
    importRow.append(ui.importBox, impBtn);

    var row = el('div', 'zb-row');
    ui.input = el('textarea'); ui.input.placeholder = 'اكتب سؤالك…';
    var sendBtn = el('button', 'zb-btn', 'إرسال لزولاي');
    sendBtn.onclick = sendToZolai;
    var localBtn = el('button', 'zb-btn ghost', 'اسأل المساعد المحلي');
    localBtn.onclick = askLocal;
    row.append(ui.input, sendBtn, localBtn);

    sheet.append(head, ui.setBox, ui.body, importRow, row);
    ui.panel.append(sheet);
    ui.panel.addEventListener('click', function (e) { if (e.target === ui.panel) closePanel(); });
    document.body.append(ui.panel);
    window.addEventListener('online', function () { flushOutbox(); });
  }

  function init() {
    try {
      loadState().then(function () { buildUi(); renderMessages(); flushOutbox(); });
    } catch (e) { /* bridge must never break the app */ }
  }
  if (typeof window !== 'undefined') {
    window.ApexBridge = { open: function () { if (ui.panel) openPanel(); }, APEX: APEX, flushOutbox: flushOutbox,
      importReplyText: importReplyText, applyProposal: applyProposal, Pure: Pure, _state: state };
    if (window.requestIdleCallback) requestIdleCallback(init, { timeout: 3000 });
    else setTimeout(init, 800);
  }
})();
