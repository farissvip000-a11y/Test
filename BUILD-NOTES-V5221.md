# APEX v5.221 — exact matches + one-screen reference/anatomy

Owner order: find exact matches for 59 proxy links + 4 absent lessons; every lesson/piece
in anatomy with its text, not name matching; verbatim local copy without losing a letter,
measured honestly; reference and anatomy together on one screen, phone-tested.

## 10 documented items
1. New licensed exact pack `anatomy/lower-exact.glb` (+LOD1): 176 structures / 88 concepts
   x2 sides from Z-Anatomy CC BY-SA 4.0 (nerves, capsules, ligaments, menisci, fascia,
   retinacula, bursae, gluteal/circumflex arteries, inguinal/popliteal nodes, skin regions).
2. Alignment into BodyParts3D frame documented (mirror x, y-0.06m, z+0.10m; landmark
   residual ~1-2cm); ZA ids use the same fixed frame in the viewer.
3. Proxy links 59 -> 4; absent lessons 4 -> 1; actual lessons 113 -> 138 of 142.
4. Honest remainder: 2.1 superficial fascia layers, 11.4 ankle synovial sheaths,
   16.4 accessory obturator (variant) stay declared proxy; 16.18 dermatomes/myotomes/
   reflexes stay absent (functional maps, no mesh in checked licensed sources).
5. Lesson-by-lesson, piece-by-piece audit registry `anatomy/lower-audit.json`.
6. One-screen split: private sheet bottom 57dvh + anatomy stage top 43dvh on phone
   (side-by-side >=760px), toggle to full sheet.
7. Page change auto-highlights the page lesson's structures silently in split mode;
   term tap highlights without closing the sheet; cross-pack structures load as layers
   keeping the sheet on screen (`ensurePackLayer`).
8. Verbatim fidelity measured on-device and displayed: original PDF shown as-is (no
   retyping); text-layer pages/chars, no-text pages, damaged extraction chars counted.
   Reference file measured: 139 pages, 18,407,507 bytes, SHA-256
   5215a86658698a4b65136a05ab42a425286f5b39f9430739e6d238dae999adc1, text layer
   300,398 chars / 36,995 words, pages 1 and 139 without text layer, 1 replacement char.
9. Licensing: attribution in UI + `anatomy/LICENSES.md`; exact pack distributed
   CC BY-SA 4.0 (ShareAlike); manifest/coverage updated with hashes.
10. Tests: lower-exact 27/27, lower-limb 1935/1935, private-sheet 57/57, phone-size
    390x844 e2e: exact pack loads 176 parts, split geometry canvas 361px above panel
    481px, zero browser errors. Real-phone test by Fariss still pending — not claimed.
