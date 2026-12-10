# Gauntlet: <scenario | topic | conversation> "<title>" (<id>)

Copy this file to `docs/prompts/gauntlets/<kind>-<id>.md`, fill in every <…>, and hand it to a fresh critic with the
app URL. Written before authoring; the bar does not move to fit the work.

## The moment

- **Persona:** <who is speaking: heritage learner, traveller, nurse or carer, service agent, …>
- **Situation:** <where, with whom, what has to happen, in two sentences>
- **Why it matters:** <what goes wrong today without it; the sources in context/research-log.json that back it>

## Acceptance (each item PASS or FAIL with evidence)

1. **Real and common:** the lines are what people actually say in this moment, in this order. Nothing a learner
   would never need; nothing obvious missing (greeting, the core ask, a likely problem, the close).
2. **Both directions:** "you say" lines and "you'll hear" lines (`who: them`), linked with `replies`.
3. **Size:** <a scenario: 4+ topics of 6+ phrases, a conversation per topic | a topic: 6+ phrases and a conversation |
   a conversation: 3–8 lines that each open their phrase>.
4. **Neutral context:** the context has no language names or characters; shared notes are about the situation.
5. **Every language present and natural:** Cantonese (Traditional + Jyutping, colloquial, 畀 not 俾 where Hong Kong
   writes it), Mandarin (Simplified + Pinyin, 您 for elders, patients and customers), Spanish (Latin American,
   usted/tú right for the relationship). A native teacher would not wince at any line.
6. **Cultural fit:** where a Spanish speaker would say something else in this situation, the Spanish is adapted
   (`en_es`, `title_es`), not translated word for word. Chinese-only detail is in `blurb_zh` / `note_yue` / `note_cmn`.
7. **Notes teach:** each phrase has at least one useful note per language (register, a literal gloss, a common
   mistake, an alternative), never filler.
8. **Lessons work:** in each study mode (Cantonese only, Mandarin only, both, Spanish only, all three) the phrase
   pages, conversation, quick check, word or character sheet and ChatGPT pronunciation and grammar links work; no
   console errors; phone and desktop layouts hold.
9. **Safety (hospital):** basic care and rapport only; interpreter framing; nothing clinical a learner could get
   dangerously wrong.
10. <anything specific to this moment>

## Reference bar

HelloChinese and SpanishDict lesson quality, a good phrasebook's coverage of the moment, Pleco-level accuracy of
readings. The critic should say where those references do better.

## Checks the critic runs

- `npm run context:report` and `npm test` (read the output).
- The app at <URL> with `?study=yue`, `cmn`, `yue,cmn`, `es`, `yue,cmn,es`; the new scenario or topic page and every
  new phrase page; the conversation's Grammar links decoded.
- A teacher read of every new line in each language.

## Verdict

WIN, LOSE (numbered fixes, most important first, each marked BLOCKING or NIT), or UNJUDGEABLE (why).

## Rounds

| Round | Date | Verdict | Main fixes |
| --- | --- | --- | --- |
| 1 | | | |
