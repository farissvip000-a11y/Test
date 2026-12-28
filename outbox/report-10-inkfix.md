# APEX version 10 ink panel fix (trial, DEVICE UNVERIFIED)

Fix: pen tools panel was fixed 300px inside a 272px bar on phones, covering undo/clear/stop in PDF reader. Panel now lives inside the bar at 100% width, one column one scroll, stop sticky. Notes editor/settings scroll overlaps: floaters step aside, bottom padding/scroll-padding clear bottom nav.

Evidence: precache regenerated 147 entries, gate PASS 91 referenced files; ui-geometry phone/tablet/laptop 144 checks: ink-pen, ink-wheel, multi-select clean at all sizes, outside/clipped/textClip/numOut zero; remaining covered/overlap are scroll-position leftovers on other screens, honestly not zero. No Gemini requests.
