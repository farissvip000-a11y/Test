# APEX v5.309 — Design-consistency batch (ChatGPT atlas report)

Base: origin/main v5.306 (a0b051c). Branch: publish/v5.309-design.
Source: CHATGPT-APEX-ATLAS-REPORT-2026-12-22.md (design 7.2/10; unify, don't rebuild).
Status: local only, NOT pushed/published. DEVICE UNVERIFIED.

## What changed
- `apex-design.css` now loads LAST in index.html (its original intent; it was
  first, so legacy sheets overrode the system) + new v5.309 unification layer:
  extended tokens (spacing/type/elevation/z-layers/floating slots), exactly
  five button types with every legacy alias mapped (primary/secondary/ghost/
  danger/icon; .pri/.tertiary/.sm aliases, sizes, disabled/loading/focus),
  one icon language (22px line icons, ic-sm/ic-lg, .ic-emoji box), three card
  levels (flat/raised/hero), spacing/sections/navigation polish, one floating
  stack with measured slots (Zolai/AI/Excellence inline-end; features pill +
  focus timer inline-start; whole stack hides under sheets/panels), content
  protection distance, compact dismissible update pill (was a full-width bar),
  long forms as bottom sheet on phones with sticky title + sticky save/cancel
  (`.form-actions`), field groups + fold-away extra fields, unified
  empty/loading/error/success states + skeleton shimmer, responsiveness for
  small phone / tablet portrait / tablet landscape / desktop / short landscape
  (no stretched phone layout), reduced-motion + print guards.
- `apex-design-system.js` (new, precached): runtime normalization only —
  icon-only buttons get accessible names, emoji icons get the unified box,
  long modals marked `.is-long`, zb update pill gains a dismiss ✕,
  `window.ApexDesign` state builders (empty/error/success/loading/skeleton).
- `apex-core.js`: update banner + updated note are compact pills with ✕
  (dismiss = Later; handshake/accept/auto-accept unchanged); modal actions
  carry `.form-actions`; dialog gets aria-label.
- SW_VERSION + APP_VERSION 5.306 -> 5.309; precache regenerated
  (119 entries; design-system.js added to CRITICAL).

## Preserved
APEX navy/purple identity, feature order, RUN / Mind Studio / anatomy / voice
personalities and engines, PDF/PPT reader toolbars (compact 44px controls),
offline behaviour, update handshake. No feature removed.

## Evidence
- tests/design-system-v5309.test.mjs: 110/110 PASS.
- features100 68 passed; reader-landscape-v5300 7/7; parity-v5305 pass
  (version regex widened to 309, same pattern as the 306 bump).
- Headless Chromium (CDP, real app) at 390/320/768/1280: zero floating
  overlaps, zero horizontal overflow, long-form sheet save button visible
  with sticky actions at every size, stack hidden under sheet, no page errors.
- Pre-existing failures on origin/main (unchanged): design-slice (browser
  timeouts), ai-fab-v5203, stale-shell-v5210, sw-cache (v5.264 counts),
  offline-autosave-v5223, update-path-v5299, v5290-buttons legacy gap.

## Honest limits
- Not device-verified; Fariss phone rating gates any 9/10 claim.
- Emoji icons are boxed uniformly, not replaced by SVG everywhere (that would
  touch every module); new code should use icon()/ApexDesign states.
- PDF/PPT full players and RUN gameplay were not re-audited visually here
  (same limit the atlas report itself declared).
