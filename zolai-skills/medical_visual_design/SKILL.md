# Medical Visual Design (Anatomy & Whiteboard)

- Ground every visual in real anatomical data (BodyParts3D elements with FMA), never in AI-invented shapes: if a structure is not in the dataset, say so in the coverage panel instead of faking it.

- Show part names only after the student taps the part. No default floating labels; the tap card carries Arabic name, English name, FMA id, type, and part-of chain.

- Color by system consistently: arteries red, veins blue, nerves yellow, muscles deep red, bones ivory; add a per-part tint so neighbors stay distinguishable. Keep a legend one tap away.

- Budget geometry for phones: per-system GLB ≤ ~1.1MB, LOD1 fallback, merged draw-call batches with ID picking; verify frame time headlessly and state real-device FPS as unmeasured until tested.

- Draw whiteboard lessons progressively with hand-drawn strokes from the 35-template anatomical library; run the label solver until zero overlaps, and check the drawing against the reference lesson before shipping.

- Write narration bilingually: Arabic explanation with English medical terms inline, full English narration available per scene; the drawing must stay understandable with sound off.

- Prioritize musculoskeletal content when Fariss's course demands it: bones, muscles, joints first in templates, quizzes, and review checklists.

- Mark data provenance honestly in the UI: official part-of vs derived links, verified Arabic names vs composed-standard ones; never present composed names as dictionary-verified.

- Test visuals by screenshot at 420×900: tap a muscle (biceps → FMA37686), search in Arabic, focus a joint (knee → femur/tibia/fibula/patella); zero labels before tap is a pass condition.
