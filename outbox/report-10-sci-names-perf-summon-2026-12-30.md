# APEX 10.20261230.28 — scientific movement names + quality-preserving performance + summon accuracy (trial, DEVICE UNVERIFIED)

Fariss orders 2026-12-30: «بدلها لي اسماء علمية» + «في لاغ قوي شديد بعطل الارزرار في الرئيسي» + «السلاسة والجودة والوضوح والخفة بدون تأثير على الجودة» + «عايز الاستدعاء باعلي دقة ممكنة».

## Scientific names (59/59)
All movement display surfaces (chooser, Arabic guide, status, current-movement bar, error messages) now show scientific English + Arabic: Elbow flexion/ثني المرفق, Shoulder abduction/إبعاد الكتف, Shoulder horizontal adduction, Ankle plantarflexion/الثني الأخمصي للكاحل, Forearm supination, Radial deviation, Metacarpophalangeal flexion, Thumb opposition, Mandibular depression, Deglutition, Gait cycle, Hip hinge… Compound movements keep honest compound labels (Overhead press, Push forward, Squat). Core descriptive names kept internal only for HBD button matching, never displayed. Build script fails if any movement lacks a scientific name.

## Performance — quality preserved (no DPR/geometry/tier reduction)
Measured headless phone sim 390×844, CPU ×4, SwiftShader software raster (exaggerates GPU cost; device is judge): before — idle rAF 70 frames/6s ≈370ms main-thread, MutationObservers ≈275ms/6s idle, button settle 1.3–5.4s. Fixes: uniform locations cached (was getUniformLocation ×~25/frame), BLEND off in opaque pass, pow→exact multiplies, compass DOM coarsened, preserveDrawingBuffer:false (was full-frame copy per composite; snapshot renders synchronously before capture, verified 858KB), observers ignore stage/canvas churn and run once per batch. After: idle rAF 26 frames/6s ≈195ms. No FPS claimed from software raster.

## Summon accuracy
Summoned bone part now emphasised ON the bone: derived region saturated, rest muted, marker pinned to nearest real surface vertex, side shown in chip (يسار/يمين). Root bug fixed: bone mesh itself was marked as outline hull, so emphasis/dimming skipped it. Camera fits bounding sphere in both axes — model stays inside bounds, sheet 218×422 within 390×844. Verified: Surgical neck of right humerus, Deltoid tuberosity of left humerus, Head of right humerus — correct part, correct side, marker on surface. Derived region still labelled derived.

## Tests
anatomy-sci-names-perf-v10 17/17 + summon assertions; perf-buttons 14/14; muscle-movement-choice 18/18; hbd-muscle-choice 18/18; p0-cycle6 50/50; precache PASS.
