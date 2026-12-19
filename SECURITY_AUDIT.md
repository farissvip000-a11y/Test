# APEX 27 — Security Audit (Round 1, v5.134)

Date: 2026-12-19. Scope: `index.html`, `apex-quality.js`, `audio-lecture.js`,
`video-translator.js`, `social.js`, `service-worker.js`. Method: grep-driven
code audit + targeted patches + headless verification. This is a client-only
PWA: there is no APEX server; the only network peers are AI providers the
student configures (with their own keys) and the optional Supabase project
for APEX SOCIAL.

## 1. innerHTML audit (54 occurrences in index.html)

Every `innerHTML` assignment was classified:

| Class | Examples | Verdict |
|---|---|---|
| Static templates / app icons | voice-screen shell, `ICON.*` swaps, RUN `body.innerHTML=''`, video icon span | Safe: no user/AI data interpolated |
| Escaped interpolation | charts (`esc(label)`, `esc(center)`), `fmtRich`/`fmt` (escape first, then add `<b>/<br>/<code>`), backup/settings titles via `esc()` | Safe after round-1 hardening (below) |
| Sanitised rich text | flashcard faces + note editor via whitelist `sanitizeHtml` (template-parsed, tag/attr allow-list, `img src` restricted to `data:image/`, `blob:`, `assets/`) | Safe |
| Attribute interpolation | card-editor image preview built `<img src="${imgUri}">` by string | **Patched**: now builds the element with `h('img', {src})` (setAttribute), so no quote break-out is possible |
| Unescaped label interpolation | AI menu buttons, highlight-convert buttons, pomodoro buttons interpolated `${label}` into `html:` | **Patched**: all four helpers now `esc(label)` |
| Chart colours | bar `fill:${color}`, donut `stroke="${s.color}"` | **Patched**: `esc()` applied (values are app palette constants; defence in depth) |
| `stripHtml` | parsed via detached `div.innerHTML` (can fire `<img onerror>` in some engines) | **Patched**: inert `<template>` parse, matching `sanitizeHtml` |

The `h()` helper's `html:` attribute (236 uses) was spot-checked: callers pass
`icon(...) + '<span>' + t()/L() app strings + '</span>'`, with user data
(`k.documentName`, `k.title`, `r.docName`, titles) consistently wrapped in
`esc()`. Rule going forward (see EXTEND.md): user/AI text goes through text
children or `esc()`; `html:` is only for app-generated markup.

DOM text paths (`textContent`, `h()` string children) are used for question
text, options, explanations, names and post bodies throughout exams,
flashcards, planner and social (`social.js` has zero `innerHTML`).

## 2. Content-Security-Policy

Added a CSP `<meta>` (v5.134):

```
default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https:;
style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:;
media-src 'self' data: blob: https:; connect-src 'self' https: wss: blob: data:;
worker-src 'self' blob:; child-src blob:; font-src 'self' data: https:;
manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src https:
```

Honest limits: the app is a single-file bundle of inline scripts, so
`'unsafe-inline'`/`'unsafe-eval'` are unavoidable today; this CSP therefore
does **not** stop an inline-script XSS by itself. What it does buy now:
`object-src 'none'` (no plugins), `base-uri 'self'` (no base-tag hijack),
`form-action 'self'` (no form exfiltration), and a tight allow-list for
workers/frames/media/connect targets. Removing `'unsafe-inline'` requires
extracting the bundle into external files with hashes — listed in
IMPLEMENTATION_ROADMAP.md. Verified headless: app boots with zero CSP
violations blocking features (see BUILD-NOTES-APEX-R1.md).

## 3. API keys

- Storage: `localStorage` keys `fariss_ai_key_<provider>` only. Keys are
  never written to IndexedDB stores, so backups (which serialise stores)
  cannot contain them by construction.
- Transport (fetch): header-only everywhere. Verified all Gemini calls use
  `x-goog-api-key`, Anthropic uses `x-api-key`, OpenAI-compatible providers
  use `Authorization: Bearer`, Ideogram uses `Api-Key`. No fetch URL contains
  a key.
- **Known exception (documented, not hidden):** the Gemini Live voice
  WebSocket (`BidiGenerateContent?key=…`) carries the key in the WS URL
  because browser WebSockets cannot set headers and Google's Live API
  accepts the key as a query parameter for API-key auth. Mitigations in
  place: the URL goes only to `wss://generativelanguage.googleapis.com`
  over TLS, the key is never logged (round-1: the live-connect log line now
  redacts), and no other code reads the WS URL. The clean fix is ephemeral
  tokens minted server-side, which needs a backend APEX does not have;
  tracked in the roadmap.
- Exports/backups (round-1): `buildBackup` runs every store through
  `ApexQuality.redactDeep` (drops secret-named fields, redacts known key
  values + secret-shaped strings) and stamps `secretsRedacted` in the
  manifest. The shared `download()` helper redacts text/JSON exports the
  same way. `toast()` redacts secret-shaped substrings so provider error
  messages cannot echo a key onto the screen. The Backup screen now shows
  a user-visible note that keys are never included.
- `redactSecrets` patterns cover Google (`AIza…`), Anthropic (`sk-ant-…`),
  OpenRouter (`sk-or-…`), OpenAI-style (`sk-…`), Groq (`gsk_…`), Cerebras
  (`csk-…`), `Bearer …`, `?key=` params, `x-goog-api-key:` headers and
  JSON secret fields. Unit-tested.

## 4. Social client hardening (social.js)

- Rendering: `el()` assigns user strings via `textContent` only; no
  `innerHTML` anywhere in the file. Round-1: avatar URLs are scheme-checked
  (`https:`/`data:image/` only) and loaded with `referrerpolicy=no-referrer`.
- Session expiry (round-1): `http()` now retries once after a forced token
  refresh on HTTP 401; concurrent refreshes share one in-flight promise;
  a failed refresh clears the session and surfaces a clear bilingual
  "session expired" message instead of a raw `http_401`.
- Duplicate operations (round-1): `btn()` disables itself while its async
  handler is pending and ignores re-entry; the offline queue `flush()` is
  re-entrancy-guarded so a queued action cannot be sent twice.
- Server-side safety (RLS, RPC validation) cannot be verified from the
  client: see SUPABASE-TEST-CHECKLIST.md for the two-account test script
  Fariss must run against his Supabase project.

## 5. Remaining risks / accepted trade-offs

1. Keys in `localStorage` are readable by any script running in the page
   (inherent to a key-in-browser design). The CSP + escaping discipline is
   the mitigation; a future option is session-only keys.
2. CSP still allows inline script (single-file bundle). XSS defence rests
   on the escaping/sanitiser discipline above, now unit-tested at the
   helper level (`escapeHtml`, `redactSecrets`).
3. `sanitizeHtml` allows `IMG` with `data:`/`blob:`/`assets/` sources
   only; SVG data URIs are excluded by the `data:image/` prefix check
   only for raster types the app itself produces — `data:image/svg+xml`
   would pass the prefix test but is inert inside `<img>` (scripts do not
   run in image context).
4. The service worker never intercepts cross-origin or non-GET requests,
   so AI traffic is untouched; same-origin GETs are network-first with
   cache fallback.
