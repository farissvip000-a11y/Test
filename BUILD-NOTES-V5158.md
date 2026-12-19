# APEX v5.158 — exam-load simulator + backlog relief (night cycle 1)
- `examLoadSimulator`: day-by-day FSRS projection to exam date from real due
  dates/intervals; scenarios (pause/half/current new), recommended new/day
  ceiling for the daily budget, overload days, heaviest days. Explicit
  assumptions (45s/review, 90s/new, interval growth x2.2); workload estimate
  only, no grade prediction. Offline, deterministic.
- `backlogReliefPlan`: spreads overdue cards over days under a cap,
  highest-lapses stay today; UI preview -> explicit apply -> undo snapshot.
  Suspended/buried/new untouched; inputs never mutated.
- UI inside Today/Plan (no new navigation), Arabic RTL, saved settings.
- Tests: tests/exam-load-v5158.test.mjs (5) + decisive/today/sw regression
  (32 total pass); headless Chromium internal screenshot, zero console
  errors. Version pins updated in older suites.
