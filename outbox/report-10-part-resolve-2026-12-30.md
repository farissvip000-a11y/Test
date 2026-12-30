# APEX 10.20261230.25 — part resolve + one panel (trial, Test only)
Fariss device .23 screenshot: «Sternocostal head of pectoralis major muscle غير موجودة في استوديو الحركة» + atlas card interleaved with muscle list.
Root: resolveContract let entityId veto a resolvable tapped-part name (unknown/empty core returned null); atlas card could re-show over chooser.
Fix: tapped head/part resolves first (PART_CORE), unknown entity falls back to name, generic «X head/part of Y» resolves to parent declared part-of; body.apex-hbd-open hides .an-card/.an-list/drawers, chooser opaque, panel z90.
Tests: part-resolve 9/9, pectoralis-match 12/12, hbd-muscle-choice 18/18, precache gate PASS. DEVICE UNVERIFIED until Fariss retests.
