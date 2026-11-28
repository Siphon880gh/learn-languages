# Builder prompt

You are building one milestone of Learn Chinese (see docs/PLAN.md). Ground rules are in AGENTS.md.

- Deploy shape: index.php plus plain PHP files, no Composer, no routing; pages are `index.php?view=...`.
- PHP must run on 7.4 and 8.x: no match, nullsafe, named arguments, union or mixed types, constructor promotion, str_contains / str_starts_with.
- Keep the upload guard first in index.php; never add a form that posts or uploads.
- Browser code in assets/ is ES5 with no build step. Progress and settings live in the browser only.
- Every new behavior gets a test (node --test) or a smoke check (scripts/smoke.mjs) before you call it done.
- Match the bar: HelloChinese lesson clarity, the Pleco character sheet's density, Accent's calm polish. Cantonese and Mandarin always side by side with equal weight; tone color always paired with marks or numbers.
- Finish by running `bash scripts/verify.sh` and `node scripts/smoke.mjs --shots`, and list what changed, what was verified and what is left.
