# APEX 27 — Feature Inventory (v5.134)

Offline key: ✅ works offline · 🌐 needs network · ◐ partial (see note).
The same matrix is shown in-app under Settings → "What works offline?".

| Feature | Route / entry | Offline | Notes |
|---|---|---|---|
| Home dashboard | `#/home` | ✅ | Briefing, continue-studying, stats |
| Library (PDF/PPTX/video/notes files) | `#/library` | ✅ | Local blobs in IndexedDB; PDF.js viewer, highlights, page notes |
| Flashcards | `#/flashcards` | ✅ | Decks, editor, browse, cloze, Anki `.apkg` import/export, FSRS-lite review (round 1) |
| Exams & question bank | `#/exams` | ✅ | MCQ/TF/short/blank, TXT import, timed attempts, item analysis (round 1) |
| Planner | `#/planner` | ✅ | Day/week/month, recurrence, exam plan, conflict warnings + carry-over (round 1) |
| Statistics | `#/stats` | ✅ | Charts, streaks, CSV export |
| Pomodoro | `#/pomodoro` | ✅ | Crash-safe timer + floating bubble |
| Notes | `#/notes` | ✅ | Rich text (sanitised), Markdown export |
| Lectures & recordings | `#/lectures` | ✅ | Record, transcribe locally stored audio |
| Search | `#/search` | ✅ | Full-text over local content |
| Knowledge map (Brain) | `#/brain` | ✅ | Topics/evidence graph |
| Today | `#/today` | ✅ | Daily tasks + due cards |
| Profile / student file | `#/profile` | ✅ | Weak pages/cards, JSON export (redacted, round 1) |
| Whiteboard | `#/whiteboard` | ◐ | Drawing offline; AI/TTS assists need network |
| Whiteboard lessons | `#/wblesson` | ◐ | Anatomical lessons offline; voice (Gemini TTS) needs network |
| 3D Anatomy | `#/anatomy` | ✅ | Models cached by the viewer (SW bypasses `/anatomy/`) |
| APEX RUN game | nav launcher | ✅ | Quiz runner; sample questions + free-run when bank empty (round 1) |
| AI assistant (chat/ask/generate) | `#/ai`, AI buttons | 🌐 | Student's own provider keys; generation validated (round 1) |
| Voice doctor (Gemini Live) | AI screen | 🌐 | WebSocket; see SECURITY_AUDIT for the `?key=` exception |
| Audio lecture | `#/audiolec` | ◐ | Generation needs network; playback + resume offline (round 1 dedupe) |
| Video translator | `#/videotr` | ◐ | Transcription/translation need network; playback + subtitles offline |
| APEX SOCIAL | `#/social` | 🌐 | Supabase; friends, tribes, challenges (round-1 client hardening) |
| Backup / restore | `#/backup` | ✅ | `.fubackup` ZIP, checksums, secret redaction (round 1) |
| Settings | `#/settings` | ✅ | Language/theme/goals/notifications/offline matrix |

## Round-1 additions (this agent)

- Question validation + repair at editor, TXT import, AI generation and
  exam start, with clear rejection messages.
- Exam item analysis on the result screen (hardest questions, weak topics,
  p-values, discrimination when ≥10 attempts).
- FSRS-lite flashcard scheduling with lossless migration from SM-2 fields.
- Planner conflict banner and one-tap carry-over of overdue tasks.
- APEX RUN: built-in sample medical questions + free-run mode.
- Security: CSP, redaction, escaping fixes, social session handling.
- Offline: SW v5.134 cache contract tests + in-app offline matrix.
