# Learn Chinese: plan, milestones and quality bar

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
