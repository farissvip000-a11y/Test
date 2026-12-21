/* APEX v5.259 — Sameh Doss 284 linked cards + FSRS-6 mastery bridge.
 * Astra attack (PART 8), team-cards staging merged.
 *
 * What this does:
 *  - Seeds the 284 real Sameh Doss lower-limb retrieval cards from
 *    anatomy/lower-limb.json (142 lessons x 2) into the db `cards`
 *    store under deck «سامح دوز — الطرف السفلي (284)». Seeding is
 *    idempotent by guid: re-running adds only missing cards and never
 *    resets scheduling. Cards carry their real lesson/page link
 *    (lessonId, cardIndex, page/pageList/pages, chapter, unitId).
 *    docId stays null: the Sameh sheet is a private on-device copy,
 *    not a documents-store record — no document is invented.
 *  - window.ApexCardsBridge.onReviewed(card, rating, ts): feeds an
 *    FSRS-6 review result into lesson mastery evidence
 *    (localStorage 'apex.lower.progress.v2') WITHOUT touching the
 *    published 30/45/25 formula. rating>=3 (Good/Easy) marks the
 *    lesson card known; <=2 marks it not known — the same cut
 *    academic-core uses for CARD_REVIEWED. Unlinked cards are no-ops.
 *  - window.ApexCardsBridge.sourceChip(card, h, lang): source strip
 *    for the review screen, shown after reveal: «سامح دوز ص N ·
 *    lesson» with a button that opens the private sheet at that page
 *    (via the anatomy place-memory key) when a sheet exists on the
 *    device, otherwise opens the lesson itself. Never a dead button.
 *
 * Rollback: removing this script + the two one-line hooks in
 * index.html restores prior behavior; seeded cards remain user data.
 */
(function () {
  'use strict';

  var SOURCE_REF = 'sameh-doss-lower-limb';
  var DECK_ID = 'deck_sameh_lower';
  var DECK_NAME = 'سامح دوز — الطرف السفلي (284)';
  var PROGRESS_KEY = 'apex.lower.progress.v2';
  var OK_RATING = 3;

  // ---------- link builder (browser port of sameh-link.mjs) ----------
  function samehGuid(lessonId, cardIndex) { return 'sameh-' + lessonId + '-' + cardIndex; }
  function newSchedule(now) { return { state: 'new', step: 0, due: now, interval: 0, ease: 2500, reps: 0, lapses: 0 }; }

  function buildSamehCards(lower, now) {
    if (!lower || !Array.isArray(lower.lessons)) throw new Error('lower-limb.json: lessons[] missing');
    var register = new Map((lower.coverageRegister || []).map(function (r) { return [r.page, r.lessonIds || []]; }));
    var cards = []; var problems = [];
    lower.lessons.forEach(function (lesson) {
      var pageList = Array.isArray(lesson.pageList) ? lesson.pageList : [];
      if (!lesson.id || !pageList.length || !Array.isArray(lesson.cards)) {
        problems.push('lesson ' + (lesson.id || '?') + ': missing id/pageList/cards'); return;
      }
      var prov = lesson.provenance || {};
      if (String(prov.referencePages) !== String(lesson.pages)) {
        problems.push('lesson ' + lesson.id + ': provenance.referencePages=' + prov.referencePages + ' != pages=' + lesson.pages);
      }
      pageList.forEach(function (p) {
        if ((register.get(p) || []).indexOf(lesson.id) < 0) problems.push('lesson ' + lesson.id + ': page ' + p + ' not in coverageRegister');
      });
      lesson.cards.forEach(function (c, cardIndex) {
        if (!c.frontAr || !c.backAr) { problems.push('lesson ' + lesson.id + ' card ' + cardIndex + ': missing frontAr/backAr'); return; }
        var guid = samehGuid(lesson.id, cardIndex);
        var card = {
          id: 'card_' + guid, deckId: DECK_ID, noteId: 'note_' + guid, guid: guid,
          ord: cardIndex, type: 'basic',
          fields: { front: c.frontAr, back: c.backAr },
          frontEn: c.frontEn || '', backEn: c.backEn || '',
          cardType: c.type || 'recall',
          tags: ['sameh', 'lower-limb', 'lesson:' + lesson.id, 'chapter:' + lesson.chapter],
          lessonId: lesson.id, cardIndex: cardIndex, chapter: lesson.chapter,
          unitId: lesson.unitId || null, page: pageList[0], pageList: pageList.slice(),
          pages: String(lesson.pages), sourceRef: SOURCE_REF, docId: null,
          lessonTitleAr: lesson.titleAr || '', lessonTitleEn: lesson.titleEn || '',
          created: now, updated: now,
        };
        var sched = newSchedule(now);
        Object.keys(sched).forEach(function (k) { card[k] = sched[k]; });
        cards.push(card);
      });
    });
    if (problems.length) throw new Error('link integrity problems:\n' + problems.join('\n'));
    return cards;
  }

  function missingSamehCards(existingCards, built) {
    var have = new Set((existingCards || []).map(function (c) { return c.guid; }));
    return built.filter(function (c) { return !have.has(c.guid); });
  }

  // ---------- mastery bridge (browser port of mastery-bridge.mjs) ----------
  function isLinkedCard(card) {
    return !!card && typeof card.lessonId === 'string' && Number.isInteger(card.cardIndex)
      && card.sourceRef === SOURCE_REF;
  }

  function applyRatingToProgress(progress, card, rating, ts) {
    if (!isLinkedCard(card)) return progress;
    var r = Number(rating);
    if ([1, 2, 3, 4].indexOf(r) < 0) return progress;
    var p = progress && typeof progress === 'object' ? progress : { lessons: {}, last: null };
    var lessons = Object.assign({}, p.lessons || {});
    var rec = Object.assign({}, lessons[card.lessonId] || {});
    var cards = Object.assign({}, rec.cards || {});
    cards[card.cardIndex] = r >= OK_RATING;
    rec.cards = cards; rec.ts = ts;
    lessons[card.lessonId] = rec;
    return Object.assign({}, p, { lessons: lessons });
  }

  function onReviewed(card, rating, ts) {
    if (!isLinkedCard(card)) return false;
    var progress;
    try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{"lessons":{},"last":null}'); }
    catch (e) { progress = { lessons: {}, last: null }; }
    var next = applyRatingToProgress(progress, card, rating, ts || Date.now());
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    return true;
  }

  // ---------- source chip for the review screen ----------
  function privateSheetMeta() {
    try { var m = JSON.parse(localStorage.getItem('apex.lower.privateSheet.v1') || 'null'); return m && m.blobId ? m : null; }
    catch (e) { return null; }
  }

  function sourceChip(card, h, lang) {
    if (!isLinkedCard(card) || typeof h !== 'function') return null;
    var ar = lang === 'ar';
    var meta = privateSheetMeta();
    var label = ar
      ? 'سامح دوز ص ' + card.pages + (card.lessonTitleAr ? ' · ' + card.lessonTitleAr : '')
      : 'Sameh Doss p.' + card.pages + (card.lessonTitleEn ? ' · ' + card.lessonTitleEn : '');
    var open = function () {
      try {
        if (meta) {
          var off = meta.pageOffset || 0;
          localStorage.setItem('apex.lower.view', JSON.stringify({ kind: 'sheet', page: Math.max(1, (card.page || 1) - off), lessonId: card.lessonId }));
        } else {
          localStorage.setItem('apex.lower.view', JSON.stringify({ kind: 'lesson', lessonId: card.lessonId }));
        }
      } catch (e) { /* place memory is best-effort */ }
      location.hash = '#/anatomy';
    };
    return h('div', { style: { maxWidth: '760px', margin: '12px auto 0', textAlign: 'center' } },
      h('button', { class: 'btn tertiary small', type: 'button', onclick: open },
        (meta ? (ar ? '📄 افتح الشيت — ' : '📄 Open sheet — ') : (ar ? '🦵 افتح الدرس — ' : '🦵 Open lesson — ')) + label));
  }

  // ---------- seeding ----------
  var seeding = null; var lowerCache = null;
  function dbApi() {
    try { return window.__r ? window.__r('js/database/db.js') : null; } catch (e) { return null; }
  }
  function loadLower() {
    if (lowerCache) return Promise.resolve(lowerCache);
    return fetch('./anatomy/lower-limb.json').then(function (r) {
      if (!r.ok) throw new Error('lower-limb.json HTTP ' + r.status);
      return r.json();
    }).then(function (j) { lowerCache = j; return j; });
  }
  function seedNow() {
    if (seeding) return seeding;
    var db = dbApi();
    if (!db) return Promise.resolve({ seeded: 0, skipped: 'db-not-ready' });
    seeding = loadLower().then(function (lower) {
      var built = buildSamehCards(lower, Date.now());
      return db.get('decks', DECK_ID).then(function (deck) {
        var deckP = deck ? Promise.resolve(deck)
          : db.put('decks', { id: DECK_ID, name: DECK_NAME, parentId: null, created: Date.now(), updated: Date.now() });
        return deckP.then(function () { return db.getAll('cards'); }).then(function (existing) {
          var missing = missingSamehCards(existing, built);
          if (!missing.length) return { seeded: 0, total: built.length };
          return db.putMany('cards', missing).then(function () { return { seeded: missing.length, total: built.length }; });
        });
      });
    }).then(function (res) { seeding = null; return res; }, function (err) { seeding = null; throw err; });
    return seeding;
  }

  function maybeSeed() {
    var hash = location.hash || '';
    if (hash.indexOf('flashcards') < 0) return;
    seedNow().catch(function () { /* seeding retries on next flashcards entry; never block the UI */ });
  }
  addEventListener('hashchange', maybeSeed);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeSeed);
  else maybeSeed();

  window.ApexCardsBridge = {
    onReviewed: onReviewed,
    sourceChip: sourceChip,
    seedNow: seedNow,
    isLinkedCard: isLinkedCard,
    buildSamehCards: buildSamehCards,
    missingSamehCards: missingSamehCards,
    applyRatingToProgress: applyRatingToProgress,
    DECK_ID: DECK_ID,
    SOURCE_REF: SOURCE_REF,
  };
})();
