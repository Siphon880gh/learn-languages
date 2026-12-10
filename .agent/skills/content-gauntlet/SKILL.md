---
name: content-gauntlet
description: Add a new scenario, topic or conversation to Learn Languages. Write a gauntlet prompt (the quality bar) first, research what learners really need without repeating past research (context/research-log.json), author it once in context/ and then in every language folder, and have a fresh critic judge it, up to four rounds. Use whenever someone asks to add, expand or fill in scenarios, topics, phrases or conversations.
---

# Content gauntlet: adding scenarios and conversations

New content goes through a **gauntlet**: a written quality bar that a fresh critic judges the work against. The
work is not done until the critic says WIN. Read `AGENTS.md` first (the context folder, the language folders, the
build rules, commit rules).

The order is always: **check the log → research → write the gauntlet → author the context → author each language →
build and test → critic → log → commit.**

## 1. Check what exists and what was already researched

```bash
npm run context:report          # scenarios, topics, phrase counts, conversations, and gaps per language
```

Then read `context/research-log.json`:

- `sources`: everything already consulted, with what it yielded. **Do not consult a source again** unless its
  `revisit_after` date has passed or you need something it was never checked for (say so in the new entry).
- `queries`: searches already run. Don't rerun one; refine it or pick a different angle.
- `candidates`: scenarios, topics and conversations already proposed, with status `proposed`, `added` or
  `rejected` and the reason. Don't re-propose a rejected candidate without new evidence. Pick up `proposed` ones
  first: the research is already paid for.

## 2. Research what learners actually need

Find real, common situations. Use the cheapest source that answers the question, and log every one you use.

- **Primary sources** (best, when you have access): the user's own situations and requests in the conversation,
  native speakers, real transcripts or recordings, workplace scripts (hospital interpreter guides, call-centre
  openings), signage and menus.
- **Secondary sources**: course syllabi and frameworks (CEFR A1–B1 can-do statements, HSK or YCT topic lists,
  ACTFL), textbooks and phrasebooks, hospital language-access guides, government travel advice.
- **Other learning apps and platforms**: which units and situations they teach (Duolingo, Babbel, Busuu,
  Pimsleur, HelloChinese, LingoDeer, ChineseClass101, SpanishPod101, italki lesson topics, Anki shared decks).
  Note the situation, not their wording: never copy another product's phrases, dialogues or lesson text.
- **Tutorials and documentation**: blog posts and guides on "essential phrases for …", teacher resources.

For each source record: what it is, its type, the date, and the situations it lists that this app lacks. A
situation that shows up in several independent sources is a strong candidate. Prefer situations that fit the
app's learners: heritage learners with family, travellers, nurses and carers, customer-service staff.

Add each idea to `candidates` with `status: "proposed"`, the sources behind it, and why it matters.

## 3. Write the gauntlet prompt (the quality bar) before authoring

Copy `gauntlet-template.md` in this folder to `docs/prompts/gauntlets/<kind>-<id>.md` and fill it in: the
persona, the real moment, the acceptance list, the reference bar, and the checks. This file is what the critic
reads. Write it **before** authoring, so the bar is not bent to fit the work.

## 4. Author the context (language-neutral)

In `context/<n>-<scenario>.txt` (a new scenario gets a new file, numbered after the last, with `order:`):

- A **scenario**: `title`, a neutral `blurb`, 4+ topics. A **topic**: `title`, neutral `blurb`, 6+ phrases, and
  usually one conversation. A **conversation**: `title`, `blurb`, 3+ lines, mostly `- you: =<phrase id>` /
  `- them: =<phrase id>` so each line links to its phrase.
- Each **phrase**: `en` (what the learner wants to say or will hear, natural English), `who: them` for things
  you'll hear, `replies:` to the phrases you'll hear back, and a shared `note` about the situation (no language
  names, no characters: the build enforces it).
- Mix "you say" and "you'll hear" lines. Polite by default for elders, patients and customers.
- Hospital content: basic care and rapport only, with the interpreter line first; never consent, diagnosis,
  medication changes or discharge teaching.

## 5. Author every language

For each folder in `languages/` add the same ids, in a file named like the context file:

- `yue/`: `yue: <Traditional> | <Jyutping>` and `note_yue`. `cmn/`: `cmn: <Simplified> / <Traditional> | <Pinyin
  with numbers>` and `note_cmn`. `zh/`: the scenario's `zh` name, `blurb_zh` for Chinese-only detail, and
  `note_both` where a Cantonese–Mandarin comparison helps. `es/`: `es` (Latin American Spanish, usted/tú by
  context) and `note_es`.
- **Cultural fit**: if a speaker of that language would say something different in that situation, adapt it in
  the language folder (`en_es` and `title_es` for Spanish) instead of translating word for word.
- Pronunciation and grammar lessons come from these lines automatically (romanization, tones, Spanish stress and
  IPA, ChatGPT prompts, quick checks). Check that the Spanish engine reads every word (`npm test` checks letters;
  add proper nouns and English loanwords to `LOAN` in `assets/spanish.js`).

## 6. Build and test

```bash
npm run build:data     # fails on structure errors; prints readings that disagree with the dictionaries
npm test
bash scripts/verify.sh # php lint, tests, headless smoke test
```

Fix or justify every reading warning. Look at the new pages in the browser in each study mode (Cantonese only,
Mandarin only, both, Spanish only) at phone and desktop widths, and read the screenshots.

## 7. Critic rounds

Start a **fresh** subagent (no shared context) with the gauntlet prompt file, the app URL and the ids added. It
answers WIN, LOSE (numbered fixes, blocking ones marked) or UNJUDGEABLE. Fix and rerun with a new fresh critic, at
most **four rounds**; if the fourth still loses, stop and report what remains. Record each round's verdict at the
bottom of the gauntlet file.

## 8. Log and commit

- Update `context/research-log.json`: candidates you added become `"added"` with the ids; ones you dropped become
  `"rejected"` with the reason; set `updated`.
- Commit in small steps (context, then each language, then the log), one plain imperative sentence each, no AI
  trailer, and push (see AGENTS.md).

## Research log format (`context/research-log.json`)

```json
{
  "version": 1,
  "updated": "YYYY-MM-DD",
  "sources": [
    { "id": "src-short-id", "type": "primary | secondary | app | tutorial | review", "title": "…", "url": "… or null",
      "checked": "YYYY-MM-DD", "revisit_after": "YYYY-MM-DD or null",
      "found": ["situations it lists, in a few words"], "notes": "…" }
  ],
  "queries": [ { "query": "…", "date": "YYYY-MM-DD", "result": "what it turned up, in one line" } ],
  "candidates": [
    { "kind": "scenario | topic | conversation", "id": "proposed-id", "scenario": "parent scenario id or null",
      "title": "…", "why": "…", "sources": ["src-short-id"], "status": "proposed | added | rejected",
      "decided": "YYYY-MM-DD or null", "reason": "why it was added or rejected", "ids": ["context ids it became"] }
  ]
}
```

`npm test` checks that the log parses, that ids are unique, and that every `added` candidate points at ids that
exist in the context.
