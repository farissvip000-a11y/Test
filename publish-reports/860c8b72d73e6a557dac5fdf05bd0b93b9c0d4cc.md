# File sorting inside folders — build 10.20261231.18 (Test only, trial)

Fariss 2026-12-31: «عايز طريقة لترتيب الملفات حسب الحجم أو أي شيء داخل
المجلدات» + «انشر طوالي».

## Fix
- «ترتيب:» select inside every folder: subject/nested folders, automatic
  folders, and the all-files view. Choice persisted (librarySort pref).
- Modes: my manual order, name A-Z / Z-A (numeric-aware), size largest /
  smallest first, newest / oldest added, by type, recently opened,
  highest progress, favorites first.
- Manual long-press drag order is the default and is protected: dragging
  is disabled while another sort is active, so a sorted view can never
  scramble his saved manual order. Search relevance and Recent untouched.

## Verification
file-sort-v10 PASS 4/4 (modes, controls in all folder views, persistence,
drag protection, comparator actually sorts size/name/date/manual/type);
share-drag-v10 PASS 5/5; update-delivery PASS 29 (SW 10.20261231.18);
offline-boot 7/7; precache gate PASS (check-precache), SW hashes match
apex-library/index/build. Shell gz ~43.7KB. Apexx untouched (.10).
DEVICE UNVERIFIED until Fariss confirms 10.20261231.18 in About and
tries sorting inside a folder.
