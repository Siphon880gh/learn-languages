# Builder prompt

You are building one milestone of Learn Languages (see docs/PLAN.md). Ground rules are in AGENTS.md.

- Deploy shape: index.php plus plain PHP files, no Composer, no routing; pages are `index.php?view=...`.
- PHP must run on 7.4 and 8.x: no match, nullsafe, named arguments, union or mixed types, constructor promotion, str_contains / str_starts_with.
- Keep the upload guard first in index.php; never add a form that posts or uploads.
- Browser code in assets/ is ES5 with no build step. Progress and settings live in the browser only.
- Languages come from one registry (Cantonese, Mandarin, Spanish). Never hard-code a language list in a view; render
  whatever the learner chose to study, with equal weight when several show side by side.
- Every new behavior gets a test (LOOP-TDD) or a Given/When/Then smoke check (LOOP-Behavior) before you call it done.
- Match the bar: HelloChinese lesson clarity, the Pleco character sheet's density, SpanishDict's pronunciation detail,
  Accent's calm polish. Tone colour always paired with marks or numbers; Spanish stress always shown by more than colour.
- Finish by running `bash scripts/verify.sh` and `node scripts/smoke.mjs --shots`, read the new screenshots, and list
  what changed, what was verified and what is left.
