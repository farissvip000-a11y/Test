# APEX v5.211 — verbatim slide explosion fix (Fariss screenshot: 245 slides)

1. Verbatim decks are hard-capped in normalizeDeck (targetSlides/maxSlides honoured, was exempt).
2. Verbatim word budget adapts with a 60-word floor, never the 25-word splitter alone.
3. No semantic dedupe in verbatim; adjacent merge preserves overflow in speaker notes.
4. Verbatim desired count accounts for no summary slide.
5. Explicit slide count honoured in verbatim; auto cap = words/80 clamped 8..60.
6. Pre-generation preview confirm: source words, cap, expected count, appendix estimate.
7. Generation request n = cap, not 0/unbounded.
8. Preview normalize passes cap for verbatim.
9. Capped decks are never re-paginated in preview (that re-exploded verbatim).
10. Optional appendix checkbox: full text in 120-word appendix slides; off = notes only.
11. buildPptx passes target for verbatim and never re-paginates capped decks; preview makeFile target = picked count.
12. Version/cache bump 5.211; regression test with a 245-slide verbatim source.
