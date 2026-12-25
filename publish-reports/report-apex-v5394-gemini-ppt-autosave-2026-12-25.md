# APEX v5.394 — Gemini PPT auto-save (trial, DEVICE UNVERIFIED)

Fariss: «ملف ppt البتولد بي جيمني ما بتحفظ»

Diagnosis: Gemini/local PPT Studio generation ended at preview only; the
PPTX was built and saved only if the manual «حفظ في المكتبة» button below
the editor was tapped. Closing first lost the deck. Manual saves also had
no generated-origin mark, so subject-less decks landed in «غير مصنفة»
instead of «ملفات مولّدة».

Fix: successful generation auto-saves to the source subject/folder (or
«ملفات مولّدة»), dated clear name (… - Gemini - YYYY-MM-DD.pptx),
Arabic confirmation + open link. Save failure keeps the built file and
offers «إعادة الحفظ» — retrying the save only, never regenerating or
spending the key again. Origin/generatedBy/sourceId stored on the record;
library generated-folder detection uses origin. Zolai/boards path untouched.

Tests: gemini-ppt-autosave-v5394 19/19 (incl. simulated failure-then-retry
with no regeneration, no real key), player-bars 16/16, logo 53/53,
balance 17/17, node --check clean, precache regenerated 128 entries.
