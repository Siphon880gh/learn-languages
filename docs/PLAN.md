# Learn Languages (formerly Learn Chinese): plan, milestones and quality bar

MVP first, then layers. Each milestone ends with automatic verification, a fresh-critic judgment against the bar, a commit and a push.

## Who it is for

| Persona | Goal | Pain today |
| --- | --- | --- |
| **Heritage learner at family events** (grew up hearing Cantonese, relatives also speak Mandarin) | Greet elders properly, follow table talk, answer the usual questions at New Year and birthdays | Apps teach only Mandarin or only Cantonese; kinship terms differ by side of the family; tones go wrong under pressure |
| **Traveler** (Hong Kong, Macau, Guangzhou, mainland, Taiwan) | Order, get around, shop, get help, understand the reply | Phrasebooks give one language, one romanization, and no replies |
| **Nurse or care aide** with Cantonese- or Mandarin-speaking patients | Build rapport and handle basic care, and know when to call an interpreter | Generic apps blur basic care and clinical talk; no safety framing |
| **Customer service agent** (phone or counter) | Open, verify, solve and close politely in either language | Needs formal register and "please hold" style phrases, side by side |

Everyone shares: wants both languages at once, needs a romanization they already know (Pinyin, Jyutping, Yale, Zhuyin…), short sessions, and pronunciation feedback.

## Quality bar (gauntlet reference)

The reference bar is **HelloChinese lesson UX + the Pleco character sheet + Accent app polish**:

- HelloChinese: clear lesson flow, big readable characters, one obvious next step, friendly tone.
- Pleco: tapping a character gives forms, readings in every system, tone, gloss and other readings, quickly and densely.
- Accent: calm editorial look, light/dark, ChatGPT button with prompt-in-URL and saved thread, no clutter.

A milestone **WINS** only if a fresh critic, looking at screenshots and using the running app, would rather use it than the reference for the milestone's scope. Otherwise **LOSE** with concrete fixes. **UNJUDGEABLE** when the app cannot be run or screenshotted automatically.

## Gates for every milestone

1. `bash scripts/verify.sh`: `php -l` on PHP 7.4.33, 8.1.13, 8.2.0, 8.4.x; `npm test` (romanization, content, ChatGPT helpers, upload guard on each PHP); data check; Playwright smoke on 7.4 and 8.x with no console errors.
2. Screenshots refreshed (`node scripts/smoke.mjs --shots`): desktop 1280, iPad 820, phone 375, dark.
3. Fresh-critic review against the bar (prompt: `docs/prompts/CRITIC.md`).
4. Small, spaced commits by the Mac's git user, with no AI co-author line, pushed to `origin main`.

**Stop and escalate to Weng** only if verification cannot run (UNJUDGEABLE) or a milestone LOSES 4 rounds in a row.

## Epics and milestones

### M1: Viewable MVP ✅ (Nov 28, 2026)
- Home with 4 scenario tiles; Cantonese and Mandarin side by side everywhere.
- Phrase pages: characters, the top 3 romanizations per language (Pinyin / Zhuyin / Wade–Giles; Jyutping / Yale / Cantonese Pinyin), per-language 繁/简 toggle (Cantonese defaults to Traditional, Mandarin to Simplified), the full line in each system, usage note, replies, previous/next.
- Character sheet: forms, gloss, readings in both languages and every system, tone contour, Listen / Slow, ChatGPT practice.
- ChatGPT button with saved thread (IndexedDB, paste panel, split-button reset, `?prompt=` from one helper).
- Romanization page: choose up to 4 of 13 systems per language, script defaults, tone colors, ChatGPT link format, saved chats, voice status.
- Content: 211 phrases, 21 topics, with notes, "You'll hear" replies, hospital basic-care notice and the interpreter phrase first.
- PHP 7.4/8.x, upload guard (`.user.ini`, `.htaccess`, `lib/guard.php`, tests), README with real screenshots.

### M2: Retention (learning-retention skill) ✅ (Nov 28, 2026)
- Copy `retention-core.js` from the Accent app verbatim, plus a `learn-chinese-retention.js` adapter. Unit = phrase; categories = [scenario, topic].
- "Mark practiced" on every phrase; default pace 1 new phrase a day; short sessions; "Welcome back" instead of streak guilt.
- Welcome popover, corner progress and diary buttons, 30-day activity strip, forecasts, badges with a gallery, days-ago recency on rows and tiles, opt-in reminders, diary page.
- Hub id `learn-chinese` for the learning dashboard. Tests copied from Accent (`TZ=America/Los_Angeles`).

### M3: Systems and script extras ✅ (Nov 28, 2026)
- Romanization page: a comparison table of tricky syllables in all 13 systems, with notes on where each is used (Taiwan Zhuyin, HK Jyutping, older textbooks Yale / Wade–Giles / Sidney Lau).
- Tone guide (`?view=tones`): contours on the Chao scale, minimal sets (妈麻马骂吗, 詩史試時市事) with audio, Cantonese checked syllables, and notes on third-tone sandhi, 一/不, the neutral tone and Cantonese changed tones. The character sheet links to it.

### M4: Dialogues, quizzes and review ✅ (Nov 28, 2026)
- A conversation for every topic (21), built from the topic's phrases with `- you: =<phrase id>` lines so each line links to its phrase; play each language's conversation aloud.
- Quick check per scenario (`?view=quiz&id=`): 8 questions mixing meaning, romanization and tone, alternating Cantonese and Mandarin, practiced phrases first; pass at 6/8 completes the quiz unit (perfect earns the badge); the Complete card is always visible.
- Missed questions feed `recordAnswer` (review after 1, 3, 7 days); `?view=review` re-asks due questions by their stable ids (`assets/quiz.js`, unit tested).
- Tone drills live on the tone guide (minimal sets with audio) and in the tone questions.

### M5: Dashboard and polish ✅ (Nov 28, 2026)
- Add `{ id: 'learn-chinese', name: 'Learn Chinese', group: 'Apps', path: 'app/learn-chinese/' }` to the learning dashboard's `apps.js`.
- Final critic pass on every page, refreshed screenshots, README update.
- The hub snapshot reads the first module, so the first module is "every phrase" (211); the dashboard card shows done of 211.

### M6: System guides and phone layout ✅ (Nov 28, 2026)
- Every romanization name opens a guide (13 systems): symbols, tones, tips, comparison, examples with audio, 5-question quiz, ChatGPT practice.
- Close or minimize; minimized guides are tiles in a fixed bottom taskbar saved in localStorage (`learn-chinese-windows-v1`).
- Shared retention core: on phones the corner buttons dock as a bottom bar, and `--rt-dock` lets any bottom bar (the taskbar) reserve space so they never overlap. Same fix committed in Accent.

## Loops

- Milestone loop: `docs/prompts/LOOP-Milestone.md` (builder → verify → critic → fix, max 4 rounds).
- Content loop: `docs/prompts/LOOP-Graph-content.md` (author → build check → reading cross-check → thinness check).
- State: `gauntlet/state.json`.

---

# Phase 2: Learn Languages

The app grows from "Cantonese and Mandarin side by side" into **Learn Languages**: study Cantonese alone, Mandarin
alone, both together, or Spanish, all on the same four scenarios (family and holidays, travel, hospital, customer
service), with ChatGPT for both pronunciation and grammar. Origin moves to
git@github.com:Siphon880gh/learn-languages.git and the folder becomes `app/learn-languages`.

Graph and loops: `docs/prompts/LOOP-Graph-expansion.md` (master graph), `LOOP-Milestone.md`, `LOOP-TDD.md`,
`LOOP-Behavior.md`, `LOOP-Graph-content-es.md`. State: `gauntlet/state.json` (Phase 2 entries L0–L7).

## Decisions

- **Study selection.** The learner picks any combination of Cantonese, Mandarin and Spanish (at least one). Presets:
  Cantonese, Mandarin, Cantonese + Mandarin (the default, so existing learners see no change), Spanish. Chosen on
  first visit, switchable from the header on every page, saved in the browser, and shareable as `&study=yue,es`.
- **One language registry** (`assets/languages.js`): id, names, voice, script type (Han or Latin), pronunciation
  systems, tone or stress model, ChatGPT wording. Views loop over the chosen languages; nothing hard-codes two.
- **Spanish default variety:** Latin American (Mexico/US). A setting switches to Spain, which changes the IPA row,
  the speech voice and the ChatGPT prompts. Register mirrors the Chinese packs: *usted* for elders, patients and customers.
- **Spanish pronunciation rows** (the Spanish counterpart of romanization rows): Syllables with stress (`po·DRÍ·a`),
  IPA (Latin America), IPA (Spain). All generated by a tested rule engine, never hand-typed.
- **Spanish word sheet** instead of a character sheet: syllables, stressed syllable and why (written accent or default
  rule), IPA, Listen / Slow, ChatGPT practice. No dictionary gloss (no open dictionary comparable to CC-CEDICT);
  meaning comes from the phrase and from ChatGPT.
- **ChatGPT:** every language card has "Practice with ChatGPT" (pronunciation; saved thread per language) and
  "Explain the grammar" (`?m=`, sentence and phrase level). Prompts name only the languages the learner studies.
- **Progress** is tracked per language: a phrase practised in Spanish does not count as practised in Cantonese.
  Existing Chinese progress carries over unchanged.
- **Rebrand:** "Learn Languages" in the header, titles, README, AGENTS.md, docs, credits, the dashboard card and the
  GitHub link. Browser storage moves from `learn-chinese-*` to `learn-languages-*` with a one-time copy, so no
  learner loses progress, settings or saved chats.

## Milestones

### L0: Rebrand and rename ✅ (Dec 9, 2026)
- Rename the folder to `/Users/wengffung/dev/web/weng/app/learn-languages`, move this session's working directory
  there, and tell Weng the new path.
- "Learn Languages" throughout: page titles, header brand, home lede, credits, README, AGENTS.md, docs, package.json,
  GitHub links (learn-languages repo). The "Learn Chinese" name stays only in history notes.
- Storage keys renamed with a one-time migration (localStorage prefs, retention, TOC, windows; IndexedDB threads),
  covered by a test and a smoke check that seeds old keys and finds them migrated.
- Learning dashboard (`app/learning-dashboard/apps.js`, its collections and test): id, name and path updated.
- Push to the new origin.

### L1: Language registry and study picker (Chinese only) ✅ (Dec 9, 2026)
- `assets/languages.js` registry; prefs gain `study` (array of language ids). The app, quiz, review, character sheet,
  tone guide, system guides and smoke test read the registry.
- A "Studying" switcher in the header (menu with the presets plus custom checkboxes), a first-visit chooser, and
  `&study=` in links.
- **Acceptance (Given/When/Then, all automated):** Cantonese only → phrase pages, scenario rows, conversations, quiz,
  review and the home sample show only Cantonese, and the layout uses the full width; Mandarin only → the same for
  Mandarin; both → today's side-by-side layout, unchanged; the choice survives a reload; `&study=cmn` overrides it.

### L2: Spanish pronunciation engine (LOOP-TDD) ✅ (Dec 9, 2026)
- `assets/spanish.js` (UMD, ES5): `syllabify`, `stressIndex` (with the reason: written accent, ends in vowel/n/s, other),
  `ipa(word, 'latam'|'spain')`, `respell` (`po·DRÍ·a`), word tokenizer that keeps ¿¡ punctuation apart.
- Golden list of at least 150 words with the hard cases from LOOP-TDD, all passing.

### L3: Spanish content (LOOP-Graph-content-es) ✅ (Dec 9, 2026)
- `es:` on all 211 phrases and every conversation line, `note_es` where register or region matters; parser, build
  and data (`data/phrases.json`) carry Spanish with engine-generated syllables and stress.
- Each scenario reviewed by a fresh Spanish-teacher critic; content tests require `es` everywhere.

### L4: Spanish in the UI ⚠️ (Dec 9, 2026: built; critic round 4 found two content items, fixed after the last round, not re-reviewed)
- Spanish card on phrase pages (words with syllables and a stress mark that is not colour alone, IPA row, Listen and
  Slow with an es-MX or es-ES voice), Spanish word sheet, scenario rows, conversations (Play), home sample.
- Quiz and review for Spanish: meaning, which syllable is stressed, and the missing written accent.
- "Sounds" guide for Spanish (`?view=sounds&lang=es`): vowels, stress and accent rules, r/rr, b/v, d, ll/y, with audio
  and a short quiz, parallel to the tone guide.
- Settings: Spanish variety (Latin America or Spain) and which pronunciation rows show.
- **Acceptance:** Spanish only, Spanish + Cantonese and all three render cleanly at 1280, 820 and 375 and in dark mode;
  every Spanish phrase page has the four buttons; no console errors.

### L5: ChatGPT for Spanish and single-language study ✅ (Dec 9, 2026)
- Spanish pronunciation practice prompt (stress, pure vowels, r/rr, b/v, d, linking, scoring 1–10) and Spanish grammar
  prompt (sentence level; phrase level with gender and agreement, conjugation, ser/estar, object pronouns,
  subjunctive, usted), both by TDD; conversations get a Spanish Grammar button.
- Prompts compare only with languages the learner studies (Cantonese only no longer mentions Mandarin).
- Live check: the real buttons open ChatGPT logged out and it answers (screenshots kept).

### L6: Progress per language, badges and dashboard ✅ (Dec 9, 2026)
- Units per language; existing Chinese units unchanged; Spanish units new. Welcome popover, diary, badges and the
  learning-dashboard snapshot show progress for the languages being studied.

### L7: Final polish ✅ (Dec 9, 2026)
- README rewritten for Learn Languages with fresh screenshots of each study mode; final critic on every page; PLAN
  and gauntlet updated.

## Human checkpoints

None of these block the loop; they are collected and reported at the end.
- Deploying the renamed folder to the server and leaving a redirect at the old `learn-chinese` path.
- A native speaker's review of the Spanish is welcome; the loop uses an AI Spanish-teacher critic.
