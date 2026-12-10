# AGENTS.md — learn-languages

Learn Languages (formerly Learn Chinese): Cantonese, Mandarin and Spanish, studied alone or side by side, for four real situations: family and holidays, travel, nursing/hospital, and customer service. Phase 2 plan and loops: `docs/PLAN.md`, `docs/prompts/LOOP-Graph-expansion.md`.

## Ground rules for any agent working here

- **Deploy shape:** `index.php` app. Other PHP files are fine. No Composer, no vendor folder, no router, no rewrite rules. Deploying = copying the folder.
- **PHP 7.4 and 8.x:** no PHP 8-only syntax or functions (no `match`, `?->`, named arguments, union/mixed types, constructor promotion, `str_contains`, `str_starts_with`, `str_ends_with`). `scripts/verify.sh` lints and smoke-tests under every PHP binary it can find (MAMP 7.4 / 8.x, Homebrew).
- **Uploads are off:** `.user.ini`, `.htaccess` and `lib/guard.php` keep uploads disabled and request bodies tiny. Don't remove them.
- **No build step at runtime:** browser code is plain ES5 in `assets/`. Node is only for `npm test`, `npm run build:data` and the smoke test.
- **Data:** content is authored in `context/*.txt` and `languages/<id>/*.txt` (see below) and compiled by `npm run build:data` into `data/phrases.json` and `data/chars.json` (both committed). Never hand-edit the JSON.
- **Progress stays in the browser** (localStorage + IndexedDB, `learn-languages-*` keys). No accounts, no server writes. Never drop `assets/storage-migrate.js`: it carries data over from the old `learn-chinese-*` names.

## The context folder: one source for every language

`context/` is the single, language-neutral source of what learners practise: the **scenarios** (family and holidays,
travel, nursing and hospital, customer service), their **topics**, every **phrase** as an English intent, and every
**conversation**. Cantonese, Mandarin and Spanish do not have their own lesson lists: each language draws from the
context and adds only its own rendition, so pronunciation lessons (romanization, tones, stress, IPA), grammar prompts
for ChatGPT, quick checks and progress all come from the same ids.

```
context/1-family.txt         # scenario: family / ## topic: … / > phrase: <id> (en, who, replies, note) / @ dialogue: <id>
languages/yue/1-family.txt   Cantonese line + notes for those same ids       (yue, note_yue, blurb_yue)
languages/cmn/1-family.txt   Mandarin line + notes                           (cmn, note_cmn, blurb_cmn)
languages/es/1-family.txt    Spanish line + notes, and its own English       (es, en_es, note_es, blurb_es, title_es)
languages/zh/1-family.txt    shared by Cantonese and Mandarin                (zh, blurb_zh, note_both)
```

- **What goes in the context:** the situation, never a language. `en` (what the learner wants to say or will hear),
  `who` (you / them), `replies` (the phrases you'll hear back), a shared `note` about the situation, titles and blurbs,
  and conversation lines (`- you: =<phrase id>` reuses a phrase). The build rejects language keys in `context/` and
  shared notes or blurbs that name a language or use characters.
- **What goes in a language folder:** only keys that language owns, under the same `# scenario` / `## topic` /
  `> phrase` / `@ dialogue` headers. The build rejects ids the context doesn't have and keys from another language.
  The full format is at the top of `scripts/content.js`.
- **Cultural fit:** a context phrase can be tied to a setting (Lunar New Year, dim sum, the MTR). A language whose
  speakers would say something else adapts it in its own folder: Spanish uses `en_es` and `title_es` for a Latin
  American counterpart (café de olla for pu'er tea), and Chinese-only detail goes in `blurb_zh`.
- **Adding a language:** add a registry entry in `assets/languages.js`, a folder `languages/<id>/` with files named
  like the context files, its keys in `owner()` in `scripts/content.js`, and a pronunciation engine if it needs one.
- **Adding scenarios or conversations:** use the gauntlet skill in `.agent/skills/content-gauntlet/SKILL.md`. It
  writes the quality bar first, researches what learners actually need (checking `context/research-log.json` so no
  research is repeated), adds the context, then every language, and has a fresh critic judge it.
- `npm run context:report` prints what the context has and what each language is missing.

## Commit rules (from Weng)

- Commit and push without asking. Origin is git@github.com:Siphon880gh/learn-languages.git (the old learn-chinese repo is history only).
- Keep commits spaced out: small, logical commits per feature or milestone, never one giant commit.
- **Never add an AI agent `Co-authored-by:` line** (or any AI trailer) to a commit message. Commit as the machine's configured git user.
- Commit messages: one plain sentence in the imperative, like the rest of Weng's repos.

## Verify before every commit

```bash
npm test               # node --test: romanization tables, context + language checks, prompt/thread helpers, guard, retention
npm run build:data     # rebuild data/*.json after any content change
bash scripts/verify.sh # php -l on 7.4 + 8.x, unit tests, headless smoke test + screenshots
```
