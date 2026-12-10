By Weng (Weng Fei Fung)
![Last Commit](https://img.shields.io/github/last-commit/Siphon880gh/learn-languages/main)
<a target="_blank" href="https://github.com/Siphon880gh" rel="nofollow"><img src="https://img.shields.io/badge/GitHub--blue?style=social&logo=GitHub" alt="Github" data-canonical-src="https://img.shields.io/badge/GitHub--blue?style=social&logo=GitHub" style="max-width:8.5ch;"></a>
<a target="_blank" href="https://www.linkedin.com/in/weng-fung/" rel="nofollow"><img src="https://img.shields.io/badge/LinkedIn-blue?style=flat&logo=linkedin&labelColor=blue" alt="Linked-In" data-canonical-src="https://img.shields.io/badge/LinkedIn-blue?style=flat&amp;logo=linkedin&amp;labelColor=blue" style="max-width:10ch;"></a>
<a target="_blank" href="https://www.youtube.com/@WengTeachesCode/" rel="nofollow"><img src="https://img.shields.io/badge/Youtube-red?style=flat&logo=youtube&labelColor=red" alt="Youtube" data-canonical-src="https://img.shields.io/badge/Youtube-red?style=flat&amp;logo=youtube&amp;labelColor=red" style="max-width:10ch;"></a>

# Learn Languages

*Formerly Learn Chinese.* Study **Cantonese, Mandarin and Spanish**, one at a time or side by side, for four real situations: family gatherings, travel, nursing and hospital care, and customer service.

Chinese phrases come with characters, the three most useful romanizations for each language and tone colours. Spanish phrases come with syllables, the stressed syllable marked, a stress respelling (po·DRÍ·a) and IPA for Latin America or Spain. Every phrase has device audio at normal and slow speed, a ChatGPT coach that says it, listens to you and scores you, and an "Explain the grammar" button that opens ChatGPT with a ready-made analysis prompt.

![Phrase page: Cantonese, Mandarin and Spanish side by side](docs/screenshots/three-languages.png)

## Choose what to study

The first visit asks what you want to study: Cantonese, Mandarin, Spanish, or a mix (any combination, set in the header's Studying menu or with `?study=yue,es`). Everything follows the choice: phrase cards, scenario rows, conversations, notes, quick checks, settings, tab titles and the ChatGPT prompts. Studying one language shows only that language's notes; studying Cantonese and Mandarin together adds "Compared" notes. Progress is kept per language family: Chinese keeps its original progress, Spanish has its own, and one "Mark practiced" counts for every language you study on that page.

| Studying menu | Cantonese only | Spanish only |
| --- | --- | --- |
| ![Studying menu](docs/screenshots/study-menu.png) | ![Cantonese only](docs/screenshots/study-cantonese-only.png) | ![Spanish only](docs/screenshots/spanish-phrase.png) |

| Spanish sounds guide | Diary with Spanish and Chinese | Cantonese and Mandarin |
| --- | --- | --- |
| ![Spanish sounds](docs/screenshots/spanish-sounds.png) | ![Diary](docs/screenshots/diary-spanish.png) | ![Cantonese and Mandarin](docs/screenshots/phrase-desktop.png) |

## Spanish

- **Every one of the 211 phrases and 21 conversations has a Latin American Spanish line**, with usted for elders, patients and customers and tú for younger family, and a Spanish usage note. A Spanish teacher reviewed the lines twice.
- **Words, not characters.** Each word is a button with its syllables underneath; the stressed syllable is bold and underlined (never colour alone). Rows to show: stress respelling, IPA, syllables. A Latin America / Spain switch changes the IPA (s or θ) and the voice.
- **Tap a word** for its sheet: syllables, why the stress falls there (written accent, the vowel/n/s rule, the consonant rule, or an accent that only tells qué from que), IPA for both varieties, Listen / Slow and Practice with ChatGPT.
- **Spanish sounds guide** (`?view=sounds&lang=es`): five pure vowels, stress and the written accent, r and rr, b and v, the soft d, ll and y, and Spain vs Latin America, each with words to hear, plus a short quiz.
- **Quick checks** ask meanings, which syllable is stressed and which spelling is right; feedback gives the rule.
- **ChatGPT prompts** for Spanish name the variety, write stress in capitals with IPA, coach the usual English-speaker pitfalls (gliding vowels, the tapped r, soft b/d/g), and explain gender and agreement, conjugation, ser vs estar, object pronouns, the subjunctive and usted vs tú.
- The engine is `assets/spanish.js`: rule-based syllables, stress, respelling and IPA, with a short list of loanwords (Shenzhen, wifi, dumplings) that keep their own sound. It is tested against a golden list of 200+ words in `tests/spanish.test.js`.

## What's inside

- **211 phrases and 21 conversations in 4 scenarios, 21 topics.** Family and holidays (59), Travel (65), Nursing and hospital (45), Customer service (42). Each phrase has a usage or politeness note, and many link to the replies you are likely to hear back ("You'll hear" phrases).
- **Cantonese and Mandarin, equal weight when studied together.** Cantonese is shown in Traditional characters and Mandarin in Simplified by default. Each card has its own 繁 / 简 switch, and the other script is always shown underneath.
- **The top three romanizations per language**, under every character:
  - Mandarin: Pinyin, Zhuyin (Bopomofo), Wade–Giles
  - Cantonese: Jyutping, Yale, Cantonese Pinyin (教院式)
  - More in the Romanization page: Pinyin with tone numbers, Mandarin Yale, Tongyong, IPA; Cantonese Yale with numbers, Sidney Lau, IPA. Pick up to four per language.
- **Conversations and quick checks.** Every topic ends with a short you / them conversation in every studied language (each line opens its phrase; play any language aloud). Each scenario has an 8-question quick check (meaning, romanization, tone for Chinese; meaning, stress, accent for Spanish). Missed questions come back for review after 1, 3 and 7 days.
- **Tone guide** with drawn contours, minimal sets (妈 麻 马 骂 吗 / 詩 史 試 時 市 事) you can hear, Cantonese short syllables, and notes on tone changes. The Romanization page also compares tricky syllables across all 13 systems.
- **Tap any character** for a Pleco-style sheet: Traditional and Simplified forms, an English gloss, the reading in both languages, a drawn tone contour, the reading in every system, other readings, Listen / Slow, and "Practice with ChatGPT".
- **Explain the grammar with ChatGPT.** Every language card has an "Explain the grammar" button, and every conversation has a Grammar button per language. It opens `chatgpt.com/?m=…` with a prompt that analyzes the sentence (type and structure as a formula) and each phrase (a table of words with romanization, literal gloss and grammatical role), explains the grammar points, compares the word order with English, and ends with a check question. It works without a ChatGPT account.
- **ChatGPT practice with saved chats** (same pattern as the Accent app). The button opens ChatGPT with a ready-made prompt asking it to say the phrase or character, have you say it, and score your initials, finals and tones. Paste the chat link back once and the button becomes "Continue in ChatGPT" for that phrase or character. The chevron starts a new chat or forgets the saved one. Links are kept in this browser (IndexedDB).
- **One new phrase a day** (learning-retention): "Mark practiced" at the end of every phrase (opening, audio or ChatGPT never counts; a phrase practiced on an earlier day can be marked reviewed for half credit), a welcome summary once a day (can be turned off), corner buttons for streak, diary and badges, a 30-day activity strip, finish-date forecasts per scenario, days-ago badges on phrases and topics, a highlight for practiced / not yet practiced phrases, a practice diary, opt-in reminders, and "welcome back" instead of streak guilt. Progress feeds Weng's learning dashboard (`learn-languages`, counted out of the phrases in the languages you study) when both are served from the same host.
- **System guides in a window you can minimize.** Every romanization name in the app (the legend under each phrase, the line labels, the character sheet, the compare table, the Romanization page) is a button. It opens a guide for the whole system, in all 13 systems: an overview, the initials and finals (or the symbols) with a playable example for each, the tones and how the system marks them, pronunciation tips, a comparison with the other systems, and a 5-question practice quiz plus a "Practice with ChatGPT" button. Spellings are generated from the same engine as the phrase pages, so they cannot drift. Close it (Esc or ×) or minimize it: a minimized guide becomes a tile in a fixed bottom taskbar, like Windows. Click a tile to reopen it. Several can be minimized at once, and the taskbar is remembered in this browser (localStorage). It is a real dialog: focus stays inside, the page behind is inert, Esc closes, and focus returns to what opened it.
- **Phone layout.** At 560px and below the corner buttons (streak, diary, badges) become a full-width bar at the bottom instead of faded circles floating over the cards, and the page leaves room for it. The taskbar stacks beneath that bar and reserves its own space, so nothing collides on phone or desktop.
- **Hospital pack safety.** It opens with "I'll get an interpreter for you" and shows a basic-care-only notice on every page.
- **Tone colors** are always paired with tone marks or numbers, never color alone. Light and dark themes, 44px touch targets, keyboard support (← → between phrases, Esc closes the sheet), reduced motion respected.

| Home | Character sheet | Phone |
| --- | --- | --- |
| ![Home](docs/screenshots/home-desktop.png) | ![Character sheet](docs/screenshots/character-sheet.png) | ![Phone](docs/screenshots/phrase-phone.png) |

| Hospital scenario | iPad | Dark |
| --- | --- | --- |
| ![Hospital](docs/screenshots/scenario-hospital.png) | ![iPad](docs/screenshots/phrase-ipad.png) | ![Dark](docs/screenshots/phrase-dark.png) |

| Conversation | Quick check | Answer feedback |
| --- | --- | --- |
| ![Conversation](docs/screenshots/dialogue.png) | ![Quick check](docs/screenshots/quick-check.png) | ![Feedback](docs/screenshots/quick-check-feedback.png) |

| Daily summary | Progress panel | Diary and badges |
| --- | --- | --- |
| ![Welcome summary](docs/screenshots/welcome-popover.png) | ![Progress panel](docs/screenshots/progress-panel.png) | ![Diary](docs/screenshots/diary.png) |

| System guide | Minimized taskbar | Phone guide |
| --- | --- | --- |
| ![System guide](docs/screenshots/system-modal.png) | ![Taskbar](docs/screenshots/system-taskbar.png) | ![Phone guide](docs/screenshots/system-modal-phone.png) |

| Phone bottom bars |
| --- |
| ![Phone bars](docs/screenshots/phone-bottom-bars.png) |

| Learning dashboard |
| --- |
| ![Learning dashboard](docs/screenshots/learning-dashboard.png) |

## Run it

Any PHP 7.4 or 8.x. No Composer, no build step for the app itself, no database.

```bash
cd learn-languages
php -S localhost:8080
# open http://localhost:8080
```

With MAMP (document root at `~/dev/web`): http://localhost:8888/weng/app/learn-languages/

**Deploy:** upload the folder (no `node_modules` needed) to any PHP host, for example `wengindustries.com/app/learn-languages/`. Pages are `index.php?view=...` query strings, so no rewrite rules are needed.

## Security: no uploads

The app takes no uploads or form posts, and refuses them anyway to block "upload a PHP file and run it" attacks:

- `.user.ini` (PHP-FPM / CGI hosts): `file_uploads = Off`, `upload_max_filesize = 1K`, `post_max_size = 64K`, `max_file_uploads = 0`.
- `.htaccess` (Apache): the same settings inside `<IfModule mod_php7.c>` / `<IfModule mod_php.c>`, plus `LimitRequestBody 65536`. No rewrite rules.
- `lib/guard.php`, run first by `index.php`: any request with files, a multipart body or more than 64 KB gets **413**; any other non-GET/HEAD request gets **405**.
- `tests/guard.test.js` checks the guard on every installed PHP version, including a live `php -S` server receiving a multipart `shell.php` upload.

## Develop

```bash
npm install                 # build-time tools only (opencc-js, pinyin-pro, to-jyutping, playwright)
npx playwright install chromium-headless-shell
npm run build:data          # context/*.txt + languages/*/*.txt -> data/phrases.json + data/chars.json
npm run context:report      # what the context holds and what each language still lacks
npm test                    # romanization, content, ChatGPT helpers, retention core, upload guard (PHP 7.4 + 8.x)
npm run smoke               # headless browser walk-through; add -- --shots to refresh docs/screenshots
npm run verify              # php -l on 7.4/8.1/8.2/8.4, tests, data check, smoke on 7.4 and 8.x
```

- **One context, every language.** `context/*.txt` is the language-neutral source: the scenarios, topics, every phrase as an English intent (who says it, the replies you'll hear, a note about the situation) and every conversation. `languages/yue/`, `languages/cmn/` and `languages/es/` add each language's line and notes for the same ids (`languages/zh/` holds what Cantonese and Mandarin share), and every lesson (romanization, tones, Spanish stress and IPA, ChatGPT pronunciation and grammar prompts, quick checks) is built from them. The format is at the top of `scripts/content.js`; `AGENTS.md` explains the rules. The build checks every syllable, Traditional/Simplified alignment, readings against to-jyutping and pinyin-pro, and that the context stays language-neutral.
- **Adding scenarios and conversations:** the `content-gauntlet` skill (`.agent/skills/content-gauntlet/SKILL.md`, also linked from `.claude/skills/`) writes a quality bar first, researches common situations (primary sources, course frameworks, other learning apps, tutorials), logs that research in `context/research-log.json` so it is never repeated, authors the context and every language, and has a fresh critic judge it.
- `scripts/fetch-cedict.sh` downloads CC-CEDICT into `.tmp/` for the English glosses.
- Retention: `assets/retention-core.js` is copied verbatim from the Accent app (core build v21); `assets/learn-languages-retention.js` is the adapter (unit = phrase per language family: `phrase:<id>` for Chinese, `phrase-es:<id>` for Spanish; path = scenario > topic; pace 1 a day). Progress lives in localStorage `learn-languages-retention-v1`. `assets/storage-migrate.js` copies browser data saved under the old name (`learn-chinese-*` keys and the `learn-chinese` IndexedDB) once, so nothing is lost after the rename.
- Romanization conversion lives in `assets/romanize.js` with golden-value tests in `tests/romanize.test.js`.
- Plan and milestones: [docs/PLAN.md](docs/PLAN.md). Loop prompts: [docs/prompts/](docs/prompts/).

**Verified (Dec 9, 2026):** `php -l` clean on PHP 7.4.33, 8.1.13, 8.2.0 and 8.4.14; 140 unit tests pass (Spanish engine golden list, content checks, language registry, quick checks, ChatGPT prompts, retention, upload guard); the browser smoke passes on 7.4.33 and 8.4.14, including every study mode, Spanish phrase pages, the sounds guide, quick checks, per-language progress, no sideways scroll at 320px with three languages, and no console errors. The ChatGPT `?m=` links were checked live, logged out.

### The ChatGPT link parameter

`assets/chatgpt.js` builds every link with one helper, `chatgptUrl(prompt)`, using `https://chatgpt.com/?m=...`, which ChatGPT sends and answers even when logged out (checked live in December 2026, when `?prompt=` opened an empty chat for a logged-out visitor). Grammar links always use `?m=` (`grammarUrl`). `?prompt=` and `?q=` remain as choices. If ChatGPT ever stops filling in the prompt, switch the format on the Romanization page (Display and ChatGPT) or change `DEFAULT_PARAM` in `assets/chatgpt.js`.

## Data credits and licenses

- **CC-CEDICT** (© MDBG, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)): English glosses. `data/chars.json` is derived from it and shared under the same license.
- **to-jyutping** (BSD-2-Clause) and **pinyin-pro** (MIT): build-time reading cross-checks and alternate readings.
- **OpenCC** via **opencc-js** (Apache-2.0 / MIT): build-time Traditional ↔ Simplified conversion.
- Reference: Unicode Unihan, words.hk, Tatoeba, Mozilla Common Voice.
- Phrases, notes and the romanization converters are original to this project.
- Audio uses your device's built-in voices (for example Sin-Ji for Cantonese and Ting-Ting or Mei-Jia for Mandarin on Apple devices).
