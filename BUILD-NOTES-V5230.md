# APEX v5.230 — Muscle motion realism (10 items)
1. Real geometry motion: distal segment rotates about the anatomical joint axis in the vertex shader (per-vertex skinning weights, smooth joint band) on BodyParts3D geometry — no fake slider.
2. Volume-preserving belly bulge for agonist/synergist; antagonist thins and stretches; activation tint.
3. Hill-type model: first-order activation dynamics (tau 40/65 ms), force-length, force-velocity (concentric fall, eccentric plateau 1.45), pennation angle change, tendon compliance.
4. AAOS clinical ROM caps: knee flexion 135, hip flexion 120, dorsiflexion 20, plantarflexion 50, elbow flexion 145.
5. Eight movements: knee flex/ext, hip flex/ext, ankle dorsi/plantar, elbow flex/ext; right/left side.
6. Coupled motion: knee tibial rotation/screw-home twist, oblique ankle axis.
7. Minimum-jerk velocity profile play/pause, speed control, external load slider, concentric/eccentric/isometric phase label.
8. Live readouts: angle, activation %, fiber length %, fL, fV, moment arm cm (varying curve), pennation, relative torque.
9. Motion weights survive LOD upgrade/rebuild (reapplied after batch build); picking uses the same deformed shader.
10. Honest limits declared in-app: estimated parameters, not patient-specific, not diagnosis; soft-tissue collision not simulated.
Tests: motion-realism 19/19; phone e2e 390x844 PASS (8 moves, shader angle 90deg, activation+bulge live, screenshots differ 0 vs 110deg, zero browser errors).
