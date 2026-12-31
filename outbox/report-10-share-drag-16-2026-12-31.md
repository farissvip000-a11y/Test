# Share out / share in to any folder / long-press drag — build 10.20261231.16 (Test only, trial)

Fariss 2026-12-31: «زر مشاركة ما شغال بشارك لباقي التطبيقات وما بقدر
بشارك من باقي التطبيقات لابيكس مباشر في اي مجلد عايز وعند الضغط علي
ملف مسافة عايز اقدر احركه».

## Roots (proven in code)
1. Outbound: share handler awaited IndexedDB blob reads before
   navigator.share — Android transient activation expired,
   NotAllowedError swallowed by .catch(()=>{}). File names could also
   lack their extension, failing canShare.
2. Inbound: share target existed but imported into one fixed folder
   «المشاركات الواردة»; manifest accept contained invalid
   application/* wildcard.
3. Drag: reorder existed in subject view but multi-select long-press
   (420ms) fired before drag could start (lift-ready at 380ms, then
   begin() refused because SEL.on) — practically impossible.

## Fix
- Files prepared at selection/menu-open; share called synchronously in
  the tap; real extension from MIME; errors surfaced; download fallback.
  «مشاركة لباقي التطبيقات» added to every file menu.
- Incoming share asks which folder: any subject/nested folder, last
  choice remembered, new folder, or «المشاركات الواردة»; duplicates
  moved to the chosen folder; postponed shares re-asked on next open.
  Manifest accept corrected/broadened.
- Long-press: lift-ready at 380ms blocks selection; drag moves and
  persists order (also while selected); release without drag selects.

## Verification
share-drag-v10 PASS 5/5; update-delivery PASS 29; offline-boot 7/7;
precache gate PASS. Old share-target-v5334 test fails on its stale
version assert (pre-existing). DEVICE UNVERIFIED.
Build .15 (live-data cut) remains unpublished pending Fariss approval;
its local changes were excluded from this publish. Apexx untouched (.10).
