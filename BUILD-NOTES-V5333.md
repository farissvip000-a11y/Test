# APEX v5.333 (trial, DEVICE UNVERIFIED, local only — no GitHub publish)

Fariss orders 2026-12-23.

## 1) Slides for Muse = our meeting way
- ROOT CAUSE of dead Generate button: in aiSlides run() the line
  `if (...) return; // no duplicate submit out.textContent=''; const c = creds('ppt');`
  swallowed `const c` into the comment -> ReferenceError: c is not defined on every tap.
- Muse mode forces professional meeting standard: verbatim EN with AR under it
  (same slide, never columns), template F full-slide scene, source images embedded,
  bold body, whole file (verbatim cap scales with content, not squeezed at 60).
- Prompt: MUSE_MEETING_SLIDES (different suitable scene keywords per slide,
  repeated terms same translation, labelled explanation separate from verbatim).
- normalizeSlides keeps titleless verbatim slides (was dropping them) + scene field;
  studio sourceScene uses scene keywords; stronger fixed colours (AA contrast kept).
- Muse reads page images (cap 8/part, all images as one ordered montage attachment;
  was: cap 0, and ask() sent only the first image).
- PPTX returns inside APEX (existing save/download/share + library), verified headless.

## 2) Internal feature tasks hidden + scroll
- ask() tasks are internal: marker prefix, internal flag (feat-* / marker / flag),
  filtered from chat render, pin bar, search (DOM), unread badge. Result to feature only.
  Old internal messages already in history are hidden too.
- Scroll: reading position never moves on its own; auto-bottom only if already at
  bottom AND new visible message; otherwise exact scrollTop kept + «↓ رسائل جديدة»
  jump button. Same guard in AI/file/explain chat logs.
- TTS audio-only replies now complete ask() (was waiting for text forever).

## 3) All AI features tested (mocked Muse relay + mocked Gemini SSE, headless)
See tests/headless-v5333.mjs + report. DEVICE UNVERIFIED.

## 4) Speed + cards complete
- Muse: 3 parallel lanes (slides/cards/questions/callModel), verbatim part
  3000 -> 15000 chars (both-lang), cards chunk 24000, result cache (identical rerun 0 calls).
- Cards/questions: WHOLE file (was 6-part sampling), parallel parts, ONLY failed part
  retried up to 6 attempts (halving on parse/size), partial result never accepted/saved.
- Slides part retry up to 4, failed part only.

## 5) Redesign AI / Library / Exams
- apex-v5333.css/js: unified APEX identity, clean cards/tabs/toolbars, strong contrast,
  phone/tablet/laptop grids, assistant buttons in a reserved dock rail (no floating
  over content, no overlap with bottom nav), no feature removed.

SW 5.333 + precache regenerated. No keys leave device, no exit from APEX,
Muse default name (Zolai only via saved name). DEVICE UNVERIFIED.
