# APEX v5.395 — download failure retry (trial, DEVICE UNVERIFIED)

Fariss: «ما نزل الملف برسل اشعار احمر»

Diagnosis: reply-attachment download failures in apex-muse.js left the
download button stuck on «جارٍ التنزيل…», promised auto-completion that
never ran, or surfaced a vague red toast with no retry. Main served
v5.394; precache 128/128 hashes verified locally.

Fix: clear Arabic reason by cause (connection / storage / relay refusal /
missing reference / unexpected) shown on the file card with an
«إعادة المحاولة» button; failure cleared on retry/success; resumable
chunks are kept. Tests: download-retry-v5395 12/12, gemini-ppt-autosave
19/19, precache regenerated 128 entries, hashes verified.
