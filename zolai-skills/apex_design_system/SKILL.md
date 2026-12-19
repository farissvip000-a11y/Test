# APEX 27 Design System

- Apply the central palette first: Primary #6948CC with its tints/shades, one accent for success, one for danger; never introduce a new hue per section.

- Give every screen exactly one primary action; move secondary actions into an overflow menu. Audit buttons before styling anything else (Phase-0 button audit).

- Size every touch target at least 48px; verify with a DOM audit and report the pass count (e.g. 99/99), not an impression.

- Design Arabic RTL first: logical properties (margin-inline-start), mirrored icons only where direction carries meaning, numbers and Latin medical terms kept LTR inside Arabic text.

- Keep typography calm and legible for long study sessions: one Arabic family, clear hierarchy (title > section > body > caption), generous line-height, no decorative fonts in study surfaces.

- Judge each section by measurable criteria before calling it done: primary-action count = 1, target audit 100%, contrast ≥ 4.5:1 for body text, zero overlapping labels, first meaningful paint on a mid-range phone.

- Prefer progressive disclosure: show the next study action, hide settings and rare actions one tap deep. The home screen answers «ماذا أذاكر الآن؟» in under 3 seconds.

- Use motion sparingly and purposefully: transitions confirm state change (card flipped, lesson step drawn); respect prefers-reduced-motion.

- Screenshot every redesigned screen at 420×900 and compare against the previous version before publishing; report what changed visually in one line per screen.

- Never copy another app's assets or layouts 1:1; take the pattern, keep APEX's own identity and Arabic-first voice.
