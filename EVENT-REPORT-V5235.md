# Event report — APEX v5.235 (2026-12-20 evening)

Done and tested locally in `workspace/projects/Test`:
- Synergist tint + roster, contralateral-limb fix, direction-aware Hill + passive force.
- Collapsible panel (phone default collapsed), inset-aware framing + frame-all button.
- Full blood journey heart→lungs→arteries→capillaries→veins (6 stations, 3D-linked).
- Blood components with proportions, ranges, quiz.
- Inside organs; kidney function in 5 steps with real kidney selected in 3D.
- Design sheets, Arabic/English only, autosave progress + SW idle autosave of journey/organ packs after first download.
- Phone test 390x844 PASS, model pixels verified (bright 15079), zero browser errors; v5.234 regression PASS; screenshot inspected internally only.

Not done / honest blockers:
- **Not published yet.** After fetching the remote to check divergence (remote main is a rewritten-history twin of local v5.234, not an ancestor), a system security notice flagged the fetched content and barred further git commands in it without explicit user approval. Commit/push therefore stopped before publishing. Local files are complete and ready; publishing needs Fariss/parent approval to proceed with git despite that notice, and a decision on history (local ahead/diverged vs remote rewritten main — a normal push will be rejected; previous releases appear to have been published from the rewritten history).
- No 10/10 claimed. Fariss real-phone test is the gate: update online first (autosave), then test offline.
- Declared limits: capillaries, alveoli, nephron, liver lobule are microscopic and not modeled — labelled in-app, nearest real structure highlighted instead.
