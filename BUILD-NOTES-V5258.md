# APEX 27 v5.258 — Podcast removal (owner decision)

- **Owner decision**: Fariss, 2026-12-21 16:32 CAT — «بودكاست الغيهو» (final cancellation, like the whiteboard).
- **Base**: v5.257 (`f3412476`, update handshake + whiteboard removal).
- **Scope**: the dedicated podcast feature only. General study audio stays complete: lecture recording + transcription, single-voice audio lectures, educational TTS, video translation.

## Removed

- `index.html`: `startPodcast()` (two-voice lesson podcast generator/player/transcript download), the «🎧 بودكاست درس» anatomy chip, the medical-lab «🎧 بودكاست» entry, and the `startPodcast` export in `window.__anatomy`.
- `apex-v5237.js`: `PODCASTS` data (5 topics), `podcast()` player, its `MODULES` entry (16 → 15 modules), and the `podcast` export. The shared `speak()` TTS helper remains (terminology pronunciation uses it). Old `podcast`/`podRate` fields in `apex.v5237.progress` become inert.
- `audio-lecture.js`: the two-voice dialogue mode end to end — `chunkLines()`, the Host/Guest prompt injection (`dlgLine`), the `multiSpeakerVoiceConfig` TTS branch + `voice2` parameter, the «وضع حوار بصوتين» checkbox + «صوت الضيف» select, `dialogue`/`voice2` in new project settings, dialogue chunk selection, and the `chunkLines` test export.
- `apex-studio.js`: the `podcast: 'audio'` output-kind alias (`audio` and `audio-summary` remain).

## Backward compatibility (saved projects)

- Saved audio-lecture projects are never modified: stored scripts (including any `Host:`/`Guest:` labels) and previously generated audio remain exactly as saved and stay playable.
- The `dialogue` flag in old settings is ignored (no UI, no dialogue generation).
- When audio is (re)generated for a text part, `Host:`/`Guest:` labels are stripped from the TTS request text only (`stripSpeakerTags`, also applied to the device-voice fallback) so the single voice never reads them aloud. The stored/displayed text is unchanged.

## Untouched

Lecture recording + transcription, single-voice audio lectures (script generation, Gemini TTS, player, chapters, timeline, export, offline), educational TTS, `video-translator.js`, `audio-split.js`, the `episode:حلقة` dictionary entry in `apex-decisive.js`, living-trial (`apex-living-v6.10`), and the v5.256 update handshake (`apex-update-ready`/`apex-update-hold` + `LIVING_KEEP`).

## Tests

- Updated: `tests/astra-crush-v5231.test.mjs`, `tests/astra-failures-v5228.test.mjs` (podcast assertions inverted to absence; their pre-existing version-pin assertions were already failing on v5.257 and are unchanged), `tests/v5237.test.mjs` (15 modules, podcast-gone assertion).
- New: `tests/podcast-removed-v5258.test.mjs` (absence + single-voice survival + tag stripping), `tests/update-path-v5258.test.mjs` (v5.257 → v5.258 handshake/light-update), `tests/podcast-removal-v5258-e2e.mjs` (browser battery incl. saved-project compatibility).

DEVICE: UNPROVEN until Fariss tests on his device.
