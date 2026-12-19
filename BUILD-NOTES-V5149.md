# APEX 27 v5.149 — every-player hardening round + honest live chat + large references

Quota checked before batches: 36% → 38% weekly, extra tokens unused; stop rule 90%.
No new surfaces, no distracting features, no images to Fariss, no secrets.

## Player × improvement × test matrix
| Player | Improvement | Test |
|---|---|---|
| Library PDF/PPT/DOCX/TXT | Broken default covers fixed (real local SVG data URI); large files (>25MB) never loaded whole to sniff type (64KB head slice), eager text extraction deferred (`textStatus: deferred-large`), truncation/failure now recorded (`truncated`/`failed` + `textChars`) instead of silent | v5149-round: covers, large import |
| Source Engine / Studio | `buildCitedExcerpt`: small (≤6k chars default) cited excerpts with page numbers from local text for Zolai, `requiresApproval:true`, `autoSend:false`; whole 100MB file is never sent via Issues | v5149-round synthetic >1M-char text: page 200 excerpt ≤6k |
| FSRS | Double-tap/key-repeat can no longer schedule twice (`ratingBusy` before first await); card+review written atomically | v5149-round FSRS guard |
| Exams / planner | In-progress exam survives reload/close: local draft stores exact question snapshot + option order + answers + flags + start time (random mode included), restored with notice, cleared on submit; double-submit guarded | v5149-round exam draft |
| Whiteboard / lectures / audio / video / anatomy / PPT | Audited; existing autosave/position/quality paths verified, no duplicate feature added. Anatomy stays BodyParts3D tap-to-name; PPT stays cited BodyParts3D with animation | existing suites (wb-anatomy, pptx-studio, studio-*) pass |
| Social / RUN | Audited only; no expansion before Supabase RLS (social) and no distracting RUN expansion | social-r2 suite passes |
| Zolai / Gemini / mailbox | Reply poll 15s → 5s while panel visible + message pending (error backoff to 60s); honest status line in panel: active-chat vs waiting, last sync time, immediate-sync button; text states semi-live adaptive checking (1m×3 → 3m×3 → 5m externally) and that APEX does not control external Zolai's schedule. Fariss > Zolai > Gemini and local-only Gemini key unchanged | v5149-round poll + status; zolai suites pass |
| Settings / backup / export | Full backup now includes `search_index`; restore applies stores+blobs in ONE IndexedDB transaction (no half-replaced data); backup parser rejects missing scope stores, count mismatches, and oversized declarations (>512MB / >5000 files) before any write | v5149-round backup tests |
| Design 320/390/430, dark/zoom | Audited via design-slice suite; one intermittent dark muted-contrast failure in full run, passes 3/3 alone (also seen pre-v5.149) — not hidden | design-slice 3/3 alone |
| Performance / data / offline | Service Worker: versioned assets (`?v=`) cache-first (immutable), no shell re-download every open; cache writes awaited; navigation stays network-first with offline fallback | v5149-round SW; sw-cache suite |

## Honest limits
- Live chat is semi-live, not instant: external Zolai checks adaptively; APEX cannot push to Muse and does not control that schedule. No reply promise while PWA closed.
- Large references: import stores the file locally; text/pages extract on demand in the reader. A 100MB reference is not fully processed at import and is never uploaded whole; only small cited excerpts go to Zolai after Fariss approval. Phone storage/browser limits still apply.
- Backup still excludes side databases (bridge/audio/video caches) and localStorage state; secrets/tokens are never included by design. Full side-DB inclusion is a later batch.
- CSP remains broad for user-chosen AI providers; tightening + SRI is a later batch with provider testing.
- No real-phone, human medical review, RLS, PowerPoint, or NotebookLM-superiority claim.

## Evidence
- Full suite: 185 tests, 184 pass, 1 intermittent design-contrast fail; design-slice alone 3/3.
- New: tests/v5149-round.test.mjs 11/11.
