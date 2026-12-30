/* APEX 27 v10 P0 cycle 6 — identity search + movement contract.
   Root fix for two live-proven failures (ChatGPT cycle 5: search 0.5,
   execution 0.5): (1) typing "pectoralis major"/"Pec" showed no
   suggestions at all; (2) picking «تقريب الذراع عبر الجسم» ran
   "Lift the head forward" instead, then a could-not-autoplay notice.

   One shared, pure module owns:
   - unified normalization (case, spaces, hamza/ة/ى forms, ال prefix,
     token order, documented abbreviations such as Pec),
   - a search index over the 491 muscle identities
     (anatomy/hbd/muscle-movements.json) joined to the 3,398 atlas
     structures (anatomy/names.json): head/part names, Arabic and
     English names, side and type on every entry,
   - the explicit movement contract {entityId, side, movementId}:
     a movement plays only when it is the exact movement the student
     picked for that exact entity; anything else is refused in Arabic
     and nothing plays instead,
   - driving the HBD core by its own precise controls
     (button.pick-move = current movement, nav.moves button.move =
     the list, aria-current = active, button.play aria-label
     Pause/"…again and again"), never by clicking whatever text leaf
     matches first, and pausing any core default movement first.

   No DOM is touched at load; every function is testable in Node. */
(function (root) {
  'use strict';

  /* Documented abbreviations students actually type. Expansion is a
     search alias only — it never renames a structure. */
  var ABBREV = {
    /* pec/pecs are handled in buildEntries: "pec" means pectoralis
       major to students, so only major entries carry the token. */
    pecs: 'pec',
    lats: 'latissimus', lat: 'latissimus',
    quads: 'quadriceps', quad: 'quadriceps',
    traps: 'trapezius', trap: 'trapezius',
    delts: 'deltoid', delt: 'deltoid',
    glutes: 'gluteus', glute: 'gluteus',
    abs: 'abdominis', calves: 'gastrocnemius'
  };
  /* Generic words that must not block a match («عضلة صدرية»,
     "pectoralis major muscle"). Removed from query AND index. */
  var STOP = { the: 1, of: 1, muscle: 1, muscles: 1, 'عضله': 1, 'العضله': 1 };
  /* Identity keys made only of generic words ("muscles of head")
     must never claim every atlas part containing "head". */
  var GENERIC = { head: 1, part: 1, region: 1, set: 1, group: 1, body: 1 };
  var SIDE_TOKENS = {
    right: 'right', left: 'left',
    'يمين': 'right', 'يسار': 'left',
    'ايمن': 'right', 'ايسر': 'left',
    'الايمن': 'right', 'الايسر': 'left'
  };

  function normalize(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[ً-ٰٟ]/g, '')          /* harakat / superscript alef */
      .replace(/ـ/g, '')                    /* tatweel */
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function tokensOf(s) {
    var out = [];
    normalize(s).split(' ').forEach(function (t) {
      if (!t) return;
      if (ABBREV[t]) t = ABBREV[t];
      /* Arabic definite article: الصدرية == صدرية, الرأسين == رأسين */
      if (t.length > 3 && t.indexOf('ال') === 0) t = t.slice(2);
      if (STOP[t]) return;
      out.push(t);
    });
    return out;
  }
  function sideOfTokens(toks) {
    for (var i = 0; i < toks.length; i++)
      if (SIDE_TOKENS[toks[i]]) return SIDE_TOKENS[toks[i]];
    return null;
  }
  function titleCase(s) {
    return String(s || '').replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  /* ---------- index over 491 identities + 3,398 atlas structures ---------- */
  function buildEntries(names, data) {
    names = names || {};
    var identity = (data && data.identity) || {};
    var idKeys = Object.keys(identity);
    /* Longest identity key contained in an atlas name wins, so
       "Long head of biceps brachii" belongs to muscle:biceps-brachii
       and "Clavicular head of pectoralis major" to the split
       muscle:pectoralis-major (its part is chosen in the studio). */
    var keyToks = idKeys.map(function (k) { return { k: k, t: tokensOf(k) }; })
      .filter(function (x) {
        return x.t.length && x.t.some(function (t) { return !GENERIC[t]; });
      })
      .sort(function (a, b) { return b.t.length - a.t.length; });
    var byToken = {};
    keyToks.forEach(function (x, xi) {
      x.t.forEach(function (t) { (byToken[t] = byToken[t] || []).push(xi); });
    });
    function identityForAtlas(en) {
      var toks = tokensOf(en);
      var set = {}, cand = {};
      toks.forEach(function (t) {
        set[t] = 1;
        (byToken[t] || []).forEach(function (xi) { cand[xi] = 1; });
      });
      var order = Object.keys(cand).map(Number).sort(function (a, b) { return a - b; });
      for (var i = 0; i < order.length; i++) {
        var kt = keyToks[order[i]].t, all = true;
        for (var j = 0; j < kt.length; j++) if (!set[kt[j]]) { all = false; break; }
        if (all) return identity[keyToks[order[i]].k];
      }
      return null;
    }

    var entries = [];
    var byAtlasKey = {};
    var arByEntity = {};
    Object.keys(names).forEach(function (key) {
      var m = names[key] || {};
      if (!m.en) return;
      var ident = identityForAtlas(m.en);
      var e = {
        kind: 'atlas',
        entityId: ident ? ident.id : 'atlas:' + key,
        atlasKey: key,
        nameEn: m.en,
        nameAr: m.ar || '',
        side: m.side || null,
        type: m.type || '',
        system: m.system || '',
        pack: m.pack || '',
        aliases: [m.concept || '', m.concept_ar || '']
          .concat(m.aliases_en || [])
          .concat(m.parent ? [m.parent.en || '', m.parent.ar || ''] : [])
      };
      entries.push(e);
      byAtlasKey[key] = e;
      /* Borrow Arabic from every part of the identity (some parts
         carry an English fallback ar; the Arabic-script ones count). */
      if (ident && m.ar && /[؀-ۿ]/.test(m.ar)) {
        var list = arByEntity[ident.id] = arByEntity[ident.id] || [];
        if (list.indexOf(m.ar) < 0 && list.length < 4) list.push(m.ar);
      }
    });

    /* One entry per identity (491): the whole muscle a student names,
       even when the atlas only carries its heads/parts. Arabic aliases
       are borrowed from its own atlas parts so «عضلة صدرية» finds it;
       a borrowed head name is never displayed as the whole's name. */
    var identityEntries = idKeys.map(function (k) {
      var ident = identity[k];
      var exactAr = '';
      var borrowedAr = arByEntity[ident.id] || [];
      var e = {
        kind: 'identity',
        entityId: ident.id,
        atlasKey: null,
        nameEn: titleCase(k),
        nameAr: exactAr,
        side: null,
        type: 'عضلة',
        system: 'muscles',
        pack: '',
        rel: ident.rel || '',
        core: ident.core || [],
        aliases: [k].concat(ident.core || []).concat(borrowedAr)
      };
      entries.push(e);
      return e;
    });

    entries.forEach(function (e) {
      var seen = {}, toks = [];
      [e.nameEn, e.nameAr].concat(e.aliases).forEach(function (s) {
        tokensOf(s).forEach(function (t) {
          if (!seen[t]) { seen[t] = 1; toks.push(t); }
        });
      });
      if (seen.pectoralis && seen.major && !seen.pec) toks.push('pec');
      if (e.side) { toks.push(e.side); toks.push(e.side === 'right' ? 'يمين' : 'يسار'); }
      e._toks = toks;
      e._norm = normalize(e.nameEn);
    });
    return { entries: entries, byAtlasKey: byAtlasKey,
      identityCount: identityEntries.length, atlasCount: entries.length - identityEntries.length };
  }

  function editDist(a, b, cap) {
    if (Math.abs(a.length - b.length) > cap) return cap + 1;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i], mn = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < mn) mn = cur[j];
      }
      if (mn > cap) return cap + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function tokenScore(q, t) {
    if (q === t) return 100;
    if (t.indexOf(q) === 0 && q.length >= 2) return 82;      /* typing prefix */
    if (q.length >= 4 && editDist(q, t, q.length >= 8 ? 2 : 1) <= (q.length >= 8 ? 2 : 1)) return 64;
    return 0;
  }
  /* Every query token must match (order-free); a side token, when
     typed, must agree with the entry side or the entry is side-free. */
  function searchEntries(entries, query, limit) {
    var qt = tokensOf(query);
    if (!qt.length) return [];
    var wantSide = sideOfTokens(qt);
    var qNorm = normalize(query);
    var scored = [];
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (wantSide && e.side && e.side !== wantSide) continue;
      var total = 0, ok = true;
      for (var a = 0; a < qt.length; a++) {
        var best = 0;
        for (var b = 0; b < e._toks.length; b++) {
          var sc = tokenScore(qt[a], e._toks[b]);
          if (sc > best) best = sc;
          if (best === 100) break;
        }
        if (!best) { ok = false; break; }
        total += best;
      }
      if (!ok) continue;
      var score = total / qt.length;
      if (e._norm === qNorm) score += 60;
      else if (e._norm.indexOf(qNorm) === 0) score += 25;
      if (wantSide && e.side === wantSide) score += 12;
      if (e.kind === 'identity') score += 4;   /* whole muscle before its heads on ties */
      score -= Math.min(10, e.nameEn.length / 12);
      scored.push({ entry: e, score: score });
    }
    scored.sort(function (x, y) {
      return y.score - x.score || x.entry.nameEn.length - y.entry.nameEn.length;
    });
    return scored.slice(0, limit || 12).map(function (x) { return x.entry; });
  }

  /* ---------- explicit movement contract ---------- */
  function entityById(data, entityId) {
    var identity = (data && data.identity) || {};
    var keys = Object.keys(identity);
    for (var i = 0; i < keys.length; i++)
      if (identity[keys[i]].id === entityId)
        return { key: keys[i], id: entityId, core: identity[keys[i]].core || [],
          rel: identity[keys[i]].rel || '' };
    return null;
  }
  function movementById(data, movementId) {
    var list = (data && data.movements) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === movementId) return list[i];
    return null;
  }
  /* The only gate a movement may pass: the exact movementId the
     student picked, for the exact entityId they picked it from.
     No default, no substitute, no strongest-first. */
  function validateMovementSelection(data, contract) {
    contract = contract || {};
    if (!contract.movementId)
      return { ok: false, errorAr: 'ما اخترت حركة بعد — اختر الحركة بنفسك أولاً، وما حتشتغل أي حركة افتراضية.' };
    var mv = movementById(data, contract.movementId);
    if (!mv)
      return { ok: false, errorAr: 'الحركة المختارة «' + contract.movementId + '» غير موجودة في قائمة حركات النواة، فما حنبدّلها بحركة تانية.' };
    if (contract.entityId) {
      var ent = entityById(data, contract.entityId);
      if (!ent)
        return { ok: false, errorAr: 'العضلة المختارة غير موجودة في سجل الهويات (491)، فما حنربطها بحركة من عندنا.' };
      var driven = [];
      (ent.core || []).forEach(function (coreName) {
        ((data.muscles || {})[coreName] || []).forEach(function (r) { driven.push(r.id); });
      });
      if (driven.indexOf(contract.movementId) < 0)
        return { ok: false, errorAr: 'حركة «' + mv.ar + '» ما من حركات «' + titleCase(ent.key) +
          '» المشغّلة في النواة، فما حنشغّلها ولا نبدّلها بغيرها.' };
      return { ok: true, movement: mv, entity: ent,
        contract: { entityId: contract.entityId, side: contract.side || null, movementId: contract.movementId } };
    }
    return { ok: true, movement: mv, entity: null,
      contract: { entityId: null, side: contract.side || null, movementId: contract.movementId } };
  }

  /* ---------- driving the HBD core precisely ---------- */
  function textOf(el) { return el ? String(el.textContent || '').trim() : ''; }
  function currentMovementName(doc) {
    var h = doc.querySelector('.pick-move h1');
    return h ? textOf(h) : null;
  }
  function isPlaying(doc) {
    var b = doc.querySelector('button.play');
    return !!(b && (b.getAttribute('aria-label') || '') === 'Pause');
  }
  /* Plays exactly mv (already contract-validated) in the core frame.
     Pauses any different/default movement first, opens the list via
     .pick-move (never by clicking a movement name), clicks the exact
     nav.moves button, then verifies aria-current / current heading.
     On any failure nothing else is started and the stage is named. */
  function driveCoreMovement(doc, mv, opts) {
    opts = opts || {};
    var waitFor = opts.waitFor || function (fn) { return Promise.resolve(fn()); };
    var result = { ok: false, stage: 'start', movementId: mv.id,
      currentBefore: null, pausedDefault: false, verified: false, sideApplied: false };
    function fail(stage) { result.stage = stage; return result; }
    return waitFor(function () { return doc.querySelector('.pick-move'); }, 30000)
      .then(function (pick) {
        if (!pick) return fail('core-not-ready');
        result.currentBefore = currentMovementName(doc);
        /* Stop the core default (e.g. Lift the head forward) before
           doing anything else, unless it already is the pick. */
        if (result.currentBefore && result.currentBefore !== mv.name && isPlaying(doc)) {
          doc.querySelector('button.play').click();
          result.pausedDefault = true;
        }
        if (result.currentBefore === mv.name) {
          result.verified = true;
          if (!isPlaying(doc)) {
            var play = doc.querySelector('button.play');
            if (play) play.click();
          }
          result.ok = true; result.stage = 'already-current';
          return result;
        }
        pick.click();   /* opens nav.moves; starts nothing */
        return waitFor(function () {
          var btns = doc.querySelectorAll('nav.moves button.move');
          return btns && btns.length ? btns : null;
        }, 15000).then(function (btns) {
          if (!btns) return fail('movement-list-not-open');
          var target = null;
          for (var i = 0; i < btns.length; i++)
            if (textOf(btns[i]) === mv.name) { target = btns[i]; break; }
          if (!target) return fail('movement-not-in-list');
          target.click();   /* the one and only movement click */
          return waitFor(function () {
            if (currentMovementName(doc) === mv.name) return true;
            var cur = doc.querySelector('nav.moves button.move[aria-current]');
            return cur && textOf(cur) === mv.name ? true : null;
          }, 15000).then(function (verified) {
            if (!verified) return fail('movement-not-verified');
            result.verified = true;
            if (opts.side && mv.sides === 'one') {
              var want = opts.side === 'right' ? 'Right' : 'Left';
              var choices = doc.querySelectorAll('button.choice-item');
              for (var j = 0; j < choices.length; j++)
                if (textOf(choices[j]) === want) { choices[j].click(); result.sideApplied = true; break; }
            }
            if (!isPlaying(doc)) {
              var play2 = doc.querySelector('button.play');
              if (play2) play2.click();
            }
            result.ok = true; result.stage = 'played';
            return result;
          });
        });
      });
  }

  /* Suggestion box geometry: under the search field, inside the
     phone viewport, never clipped off-screen. Pure for testing. */
  function suggestBoxPosition(rect, vw, vh) {
    var margin = 8;
    var width = Math.min(vw - margin * 2, Math.max(rect.width, Math.min(340, vw - margin * 2)));
    var left = Math.max(margin, Math.min(rect.left, vw - width - margin));
    var top = rect.bottom + 6;
    var maxHeight = Math.max(160, Math.min(Math.round(vh * 0.55), vh - top - margin));
    return { left: left, top: top, width: width, maxHeight: maxHeight };
  }

  var api = { normalize: normalize, tokensOf: tokensOf, buildEntries: buildEntries,
    searchEntries: searchEntries, entityById: entityById, movementById: movementById,
    validateMovementSelection: validateMovementSelection,
    driveCoreMovement: driveCoreMovement, currentMovementName: currentMovementName,
    suggestBoxPosition: suggestBoxPosition, ABBREV: ABBREV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ApexIdentitySearch = api;
})(typeof window !== 'undefined' ? window : null);
