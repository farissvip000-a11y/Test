# Arabic Terminology — APEX Anatomy (BodyParts3D v2)

Every published element (2,224) carries an Arabic name with an explicit review status.
No name is ever labelled «معتمد» (approved) before human medical review.

## Review statuses

| Status | UI badge | Meaning |
|---|---|---|
| `verified_dictionary` | موثّق قاموسيًا | Exact match with a documented Arabic medical term (Unified Medical Dictionary usage / standard anatomical Arabic nomenclature as encoded in the project dictionary: 851 base entries + curated overrides). |
| `composed_standard` | مصطلح قياسي مركّب | Built by the deterministic composition rules below from documented roots; pending human review. |
| `machine_suggested` | مقترح آلي — لم يُراجع طبيًا | Rule-less fallback. **Count in v2: 0.** |

## Coverage (v2, 2026-12-19)

| System | Elements | Dictionary-documented | Standard composed | Documented+composed |
|---|---|---|---|---|
| Cardiovascular | 891 | 116 | 775 | 100% |
| Respiratory | 328 | 28 | 300 | 100% |
| Muscles | 340 | 161 | 179 | 100% |
| Skeleton | 290 | 75 | 215 | 100% |
| Nervous | 148 | 63 | 85 | 100% |
| Digestive | 96 | 32 | 64 | 100% |
| Sensory | 59 | 42 | 17 | 100% |
| Joints | 35 | 6 | 29 | 100% |
| Urinary | 18 | 17 | 1 | 100% |
| Endocrine | 13 | 13 | 0 | 100% |
| Lymphatic | 3 | 3 | 0 | 100% |
| Skin | 3 | 3 | 0 | 100% |
| **Total** | **2,224** | **559 (25.1%)** | **1,665 (74.9%)** | **100%** |

Round 1 baseline was 22.1% dictionary-exact with the remainder unflagged machine
suggestions; respiratory was 1.5% and cardiovascular 12.9% dictionary-exact.
Round 2 replaced the flat fallback with rule-based composition and per-name status.

## Composition rules (deterministic, `bp3d/arabic_v2.py`)

1. **Exact dictionary first.** Full-name matches (851-entry base dictionary +
   curated overrides for laryngeal muscles, taeniae, interossei, teeth, etc.)
   are `verified_dictionary`.
2. **Head-noun composition.** English order is reversed into Arabic adjective
   order: the relational adjective nearest the head comes first, positional
   adjectives last, ordinals final (e.g. *anterior spinal artery* →
   الشريان الشوكي الأمامي; *anterior inferior cerebellar artery* →
   الشريان المخيخي السفلي الأمامي).
3. **Gender agreement + definiteness.** Adjectives agree with the head noun
   (العضلة القابضة، الشجرة القصبية اللسينية السفلية); prepositional adjectives
   (تحت البكرة، بين العظام) are not prefixed with ال.
4. **Systematic vessel/nerve/muscle patterns.**
   - الشريان/الوريد + relational name (الشريان القطعي الأمامي، الوريد نظير الفرد الإضافي)
   - العصب + descriptor (العصب الأنفي الهدبي، العقدة الهدبية)
   - Muscle action patterns: العضلة القابضة/المبعدة/المقابلة + object
     (العضلة القابضة القصيرة لإبهام القدم، العضلة المبعدة للخنصر)
   - Latin binomials: main adjective then positional qualifier
     (العضلة الحرقفية الضلعية الرقبية، العضلة ذات الرأسين العضدية)
   - Bronchial trees: الشجرة القصبية + segment path (الشجرة القصبية القطعية القاعدية الإنسية)
   - Teeth: kind + dentition + ordinal/position + jaw
     (الضرس الدائم الأول السفلي، القاطعة الدائمة المركزية العلوية)
   - Hepatovenous segments with Roman ordinals (القطعة الكبدية الوريدية التاسعة)
5. **Part/whole (`of`) handling.** Bare heads use idafa (جذع الشريان، فص الكبد،
   شريان التلم قبل المركزي); qualified heads use ل (الفرع السفلي للعصب محرك العين);
   part/subdivision/portion use من (الجزء البعيد من الصائم).
6. **Laterality.** Element names are side-stripped; the side is appended as
   « — يمين/يسار» so bilateral pairs share one composed term.
7. **Chains and classes** (part-of ancestors, IS-A classes) are composed with
   the same rules (generic mode), so breadcrumb Arabic is consistent; the
   builder reports zero unknown tokens across names, chains, classes and concepts.

## Honest limits

- `composed_standard` means *rule-conformant*, not *clinician-approved*. A human
  medical review (checklist: `REVIEW-CHECKLIST.md`, top 200 core terms) is still
  required before any name may be called approved.
- A small number of composed names prefer the UMD variant that differs from some
  regional textbooks (e.g. الوريد الحرقفي الباطن for internal iliac vein).
- Generic indefinite forms are kept where Arabic anatomical lists use them
  (e.g. عظم سمسمي).
