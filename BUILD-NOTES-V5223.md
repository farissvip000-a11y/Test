# APEX v5.223 — autosave + offline anatomy (Fariss screenshot 2026-12-20 15:05)

Root cause: viewer cached fetched models only when NO service worker
controlled the page (`!swControlled`), while the SW passed /anatomy/ through
uncached — so with SW active (normal PWA) models were NEVER autosaved.
Offline, skeleton-skull demanded a GLB file. Also navigator.onLine can lie.

10 items:
1. Viewer always autosaves every fetched model to anatomy cache.
2. SW cache-first for /anatomy/ into apex-anatomy-bp3d-v2 (bare-name key).
3. Core anatomy precache in idle: names + skeleton LOD1 x5 + lower-exact LOD1 (~5MB, skipped on saveData/2g).
4. Offline missing-model screen: honest Arabic, retry button, auto-retry on reconnect, GLB picker optional only.
5. Visible autosave pill «✓ حُفظ تلقائيًا على جهازك HH:MM» on every committed DB write and model save.
6. Connection probe: onLine=false verified by no-store manifest probe before trusting banner; probe bypasses SW cache.
7. Probe re-checks on offline event and app return (visibilitychange).
8. Private sheet unchanged: local-only, excluded from backups/repo.
9. storage.persist already requested at boot (kept).
10. Version v5.223 everywhere + tests/offline-autosave-v5223 (10/10).

Honest limits: sandbox e2e cannot register SW via Fetch interception
(reg:false), so offline proof is unit/logic level; Fariss phone after one
online open is the real proof. First online open after update downloads
core anatomy in idle (not on saveData/2g).
