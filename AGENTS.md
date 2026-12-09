# AGENTS.md — learn-languages

Learn Languages (formerly Learn Chinese): Cantonese, Mandarin and Spanish, studied alone or side by side, for four real situations: family and holidays, travel, nursing/hospital, and customer service. Phase 2 plan and loops: `docs/PLAN.md`, `docs/prompts/LOOP-Graph-expansion.md`.

## Ground rules for any agent working here

- **Deploy shape:** `index.php` app. Other PHP files are fine. No Composer, no vendor folder, no router, no rewrite rules. Deploying = copying the folder.
- **PHP 7.4 and 8.x:** no PHP 8-only syntax or functions (no `match`, `?->`, named arguments, union/mixed types, constructor promotion, `str_contains`, `str_starts_with`, `str_ends_with`). `scripts/verify.sh` lints and smoke-tests under every PHP binary it can find (MAMP 7.4 / 8.x, Homebrew).
- **Uploads are off:** `.user.ini`, `.htaccess` and `lib/guard.php` keep uploads disabled and request bodies tiny. Don't remove them.
- **No build step at runtime:** browser code is plain ES5 in `assets/`. Node is only for `npm test`, `npm run build:data` and the smoke test.
- **Data:** phrase packs are authored in `content/*.txt` and compiled by `npm run build:data` into `data/phrases.json` and `data/chars.json` (both committed). Never hand-edit the JSON.
- **Progress stays in the browser** (localStorage + IndexedDB, `learn-languages-*` keys). No accounts, no server writes. Never drop `assets/storage-migrate.js`: it carries data over from the old `learn-chinese-*` names.

## Commit rules (from Weng)

- Commit and push without asking. Origin is git@github.com:Siphon880gh/learn-languages.git (the old learn-chinese repo is history only).
- Keep commits spaced out: small, logical commits per feature or milestone, never one giant commit.
- **Never add an AI agent `Co-authored-by:` line** (or any AI trailer) to a commit message. Commit as the machine's configured git user.
- Commit messages: one plain sentence in the imperative, like the rest of Weng's repos.

## Verify before every commit

```bash
npm test               # node --test: romanization tables, content checks, prompt/thread helpers, guard, retention
npm run build:data     # rebuild data/*.json after any content change
bash scripts/verify.sh # php -l on 7.4 + 8.x, unit tests, headless smoke test + screenshots
```
