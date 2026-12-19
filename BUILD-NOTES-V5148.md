# APEX 27 v5.148 — Zolai mailbox replies appear inside APEX

Real-phone evidence: Fariss messages reached apex-mailbox Issues #1–#4 and Zolai replied with
`<!-- apex-zolai-reply:ID -->` marker comments on #3/#4, but the replies did not appear in APEX;
manual import bubbles showed clipboard/JSON errors labelled as local Gemini.

Fixes:
- GitHub API requests use `cache: 'no-store'` so a reply can never be hidden by a stale HTTP cache.
- Comment-fetch errors are surfaced (Arabic in-app message) instead of silently returning no replies.
- Poll pending set no longer requires the stored envelope; any unreplied Fariss message with a
  transport ref (or sent/awaiting/unknown status) is polled, newest first.
- Poller is a single chain; `kick()` polls immediately (panel open / visibility return / after send).
- Explicit «مزامنة الردود» button in the Zolai panel head: one sync, honest Arabic result,
  no clipboard, no JSON, no Gemini.
- Marker reply renders as an inert Zolai bubble (`from:'zolai'`, textContent), deduped by
  comment id and by existing replyTo+text bubble.
- System notices are labelled «نظام APEX / تنبيه داخل APEX», never as local Gemini.

Acceptance still requires Fariss real-phone confirmation that the #3/#4 replies (or a new round
trip) appear inside APEX after updating to v5.148.
