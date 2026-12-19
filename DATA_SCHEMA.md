# APEX 27 — Data Schema (v5.134)

## Storage layers

| Layer | Where | Contents |
|---|---|---|
| Main DB | IndexedDB `fariss-uni`, DB_VERSION 5 | All study data (stores below) |
| Video translator DB | IndexedDB `apex-videotr` | VT projects, segments, terms (never touches main DB) |
| Audio lecture DB | IndexedDB (module-owned) | Lecture projects + generated audio blobs |
| localStorage | `fariss_ai_*`, `apex_*`, `al_*` | AI provider/model/**keys**, UI prefs, playback positions, social session |
| Service worker cache | `apex-27-v5.134` | App shell + lazy modules (see PERFORMANCE_BASELINE) |

AI keys live **only** in localStorage — never in IndexedDB — so backups
cannot contain them (round 1 adds redaction as a second line of defence).

## Main DB stores (`js/database/schema.js`)

| Store | Key | Indexes | Purpose |
|---|---|---|---|
| subjects | id | semesterId, name | Courses |
| semesters | id | name | Terms |
| folders | id | subjectId, parentId | Library folders |
| documents | id | subjectId, folderId, favorite, lastOpened, kind | Files (metadata; bytes in `blobs`) |
| blobs | id | — | File bytes, covers, recording audio |
| tasks | id | date, subjectId, documentId, done | Planner tasks |
| sessions | id | subjectId, taskId, documentId, start | Study sessions |
| pomodoros | id | subjectId, start, taskId | Focus history |
| decks | id | parentId, name | Flashcard decks (tree via parentId) |
| cards | id | deckId, due, noteId, state | Flashcards + scheduling fields |
| reviews | id | cardId, ts | Review log |
| exams | id | subjectId | Exam definitions |
| questions | id | subjectId, examId, difficulty | Question bank |
| attempts | id | examId, ts | Exam attempts (detail + snapshot) |
| notes | id | subjectId, documentId, favorite, updated | Notes |
| prefs | key | — | Key-value preferences |
| stats | key | — | Key-value stats (exam plan, APEX RUN progress, OCR cache…) |
| search_index | id | — | Search postings |
| lectures | id | updated | Lecture workspaces |
| recordings | id | lectureId, created | Voice recordings |
| topics | id | subjectId | Knowledge-map topics |
| evidence | id | topicId, ts | Mastery evidence |
| whiteboards | id | updated | Whiteboard docs |
| wbdocs | id | — | Whiteboard lesson docs |

Record validation (`VALIDATION` in schema.js) enforces required fields per
store on validated writes and on backup restore; extra fields are allowed
(forward-compatible).

## Key record shapes

### Question (`questions`)
```json
{ "id": "q…", "type": "mcq|tf|short|blank", "text": "…",
  "options": ["…"], "correct": 0,            // mcq: zero-based index; tf: boolean
  "answers": ["…"],                          // short: accepted answers
  "explanation": "…", "difficulty": "easy|medium|hard",
  "subjectId": "…|null", "topic": "…",       // topic added round 1 (weak-topic analysis)
  "sourceDocId": "…", "sourcePage": 3, "source": "ai|txt|manual",
  "created": 0, "updated": 0 }
```
Blank questions embed answers as `[[answer|alternative]]` in `text`.
Round-1 validation (`ApexQuality.validateExamQuestion`): ≥2 distinct
non-empty options, exactly one in-range answer index, explanation present,
difficulty + topic present (topic/explanation downgradable to warnings for
legacy imports).

### Attempt (`attempts`)
```json
{ "id": "att…", "examId": "…", "title": "…", "ts": 0, "durationMs": 0,
  "score": 0, "total": 0, "autoSubmitted": false, "flaggedQuestionIds": [],
  "detail": [{ "qid": "…", "answer": …, "correct": true, "points": 1, "max": 1 }],
  "snapshot": [ /* full question copies as taken */ ] }
```
The snapshot makes results and item analysis stable even if the bank is
edited later. Item analysis needs ≥10 attempts per question before it
reports discrimination; below that it reports `insufficient_data`.

### Card (`cards`) — SM-2 legacy + FSRS (round 1)
Legacy fields (still written, still read by queue/maturity code):
`state` (`new|learning|review|relearning`), `step`, `due` (ms epoch),
`interval` (days), `ease` (per-mille, 2500 default), `reps`, `lapses`,
plus content: `deckId`, `noteId`, `type`, `fields{front,back}`, `tags`,
`suspended`.
Round-1 FSRS fields (added losslessly by `migrateCardToFsrs`, updated by
`fsrsSchedule`):
```json
"fsrs": { "stability": 12.4, "difficulty": 5.2, "state": "review",
          "reps": 6, "lapses": 1, "lastReview": 0,
          "elapsedDays": 9.8, "retrievability": 0.91 }
```
Mirroring rules: `due = lastReview + intervalFor(stability)` (90% target
retention ⇒ interval ≈ stability days), `ease = 250 × (15 − difficulty)`,
`interval` = rounded stability days in review. Migration derives
`stability = max(0.5, legacy interval)`, `difficulty = 15 − ease/250`
(clamped 1–10). No legacy field is ever deleted.

### Review (`reviews`)
`{id, cardId, ts, rating 1–4, prevState, prevInterval, interval, ease,
stability?, difficulty?, subjectId, duration, imported?}` — stability/
difficulty added round 1 for FSRS reviews.

### Task (`tasks`)
`{id, title, date, deadline, start, end, duration, priority high|med|low,
subjectId, documentId, documentName, section, target, repeat
none|daily|weekly|monthly, repeatUntil, done, doneDates[], workLog[],
carryCount, carriedFrom, overdueDays}` — last three added by round-1
carry-over (`carriedFrom` keeps the original date; `carryCount` increments
per carry; priority bumps one level at ≥2 days overdue).

### Backup (`.fubackup`)
ZIP: `manifest.json` + `data/<store>.json` + `blobs/<id>`. Manifest:
`{format:'fariss-backup', version:1, app, appVersion:'5.134', createdAt,
scope, dbVersion, counts, files:{path:{sha256,size,type}},
secretsRedacted, secretsNote}`. Scopes: `all` (22 stores + blobs),
`notes`, `stats`, `settings`. Restore validates structure, checksums and
record shapes **before** writing anything.

## Migrations

- IndexedDB: `MIGRATIONS` in schema.js, run in the versionchange
  transaction; additive only, never drop stores.
- Pure data transforms: `ApexQuality.migrateKv(data, migrations, target)`
  (versioned, deep-cloned, throws on gaps) and `migrateApexStores`
  (v1→v2: question topics, card FSRS fields, task carryCount). Unit-tested
  in `tests/apex-quality.test.mjs`.
