# Blind benchmark packet — APEX vs NotebookLM

Run: bench-b71054b7 · Sources (ids only, nothing uploaded): to be filled by Fariss
Blind labels are sealed in the run record; scorers see only A and B.

## Tasks
- qa-cited: Source Q&A with exact page/slide citations (min samples 20)
- summary: One-chapter summary (min samples 5)
- flashcards: Retrieval flashcards from source (min samples 20)
- questions: Exam questions with explained answers (min samples 20)
- mindmap: Structural mind map (min samples 5)
- ppt: Animated presentation with images and citations (min samples 3)
- audio: Audio summary / audio lecture (min samples 3)
- conflict: Source-conflict detection without silent resolution (min samples 5)

## Criteria (0-10 each)
- citation-accuracy (25%): Citation accuracy
- grounding (20%): Source grounding, no fabrication
- coverage (15%): Content coverage
- study-value (15%): Study and retrieval value
- arabic-clarity (10%): Arabic clarity and terminology
- speed-offline (10%): Speed, offline and data use
- export (5%): Export quality and reuse

Rules: same sources and prompts for both systems; scorers blind to identity;
fabricated citation scores 0 on citation-accuracy and grounding for that sample;
no superiority claim without complete scoring, minimum samples and margin >= 0.5/10.

## How to run (manual, Fariss-controlled)
1. Fariss picks the same source set for both systems. Nothing is uploaded by APEX or by this packet; any NotebookLM upload is Fariss's own explicit action in his Google account.
2. Run every task in tasks.json in both systems with identical prompts; save outputs under blind labels A/B only.
3. A scorer who does not know which label is which fills scoring.csv (0-10 per criterion, sample counts per task).
4. Record scores in APEX (search screen benchmark panel) or via ApexStudio.recordBenchmarkScore; scoreBenchmark decides.
5. No superiority claim unless scoring is complete, minimum samples are met, and the margin is at least 0.5/10.
