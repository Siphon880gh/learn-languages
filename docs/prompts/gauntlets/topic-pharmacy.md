# Gauntlet: topic "At the pharmacy" (travel/pharmacy)

Written before authoring; the bar does not move to fit the work. Hand this to a fresh critic with the app URL.

## The moment

- **Persona:** a traveller (or a heritage learner visiting family abroad) who has caught a cold, has a headache or an upset stomach, and walks into a local pharmacy.
- **Situation:** they say what's wrong, the pharmacist asks how long it has lasted and about allergies, recommends something, and explains how to take it; the traveller checks they understood.
- **Why it matters:** the app has "Where's the nearest pharmacy?" and "I don't feel well" but nothing for the exchange inside. Pharmacy and doctor visits appear as their own units in several independent courses and frameworks (see `context/research-log.json`: src-memrise-mx-health, src-udemy-complete-chinese, src-edinburgh-a2).

## Acceptance (each item PASS or FAIL with evidence)

1. **Real and common:** asking for something for a cold, naming two or three everyday symptoms, the pharmacist's usual questions (how long, any allergies), how to take it, and the "see a doctor if it doesn't improve" advice. Nothing clinical a traveller would not say.
2. **Both directions:** at least 4 "you'll hear" lines (`who: them`), each linked from the line it answers with `replies`.
3. **Size:** 8+ phrases and one conversation of 6–8 lines that each open their phrase.
4. **Neutral context:** no language names or characters in `context/2-travel.txt` for this topic; the shared notes are about the situation.
5. **Every language present and natural:** Cantonese (Traditional + Jyutping, Hong Kong colloquial: 食藥, 藥物敏感, 琴日), Mandarin (Simplified + Traditional + Pinyin, 您 from the pharmacist), Spanish (Latin American; usted from the pharmacist; the cold word regional variants noted). A native pharmacist would not wince at any line.
6. **Cultural fit:** where wording differs by region (resfriado / gripa, 傷風 / 感冒, 藥房 / 药店) a note says so.
7. **Notes teach:** each phrase has a useful note in at least the shared context or each language (swap-in words, a literal gloss such as "eat medicine", gender agreement in alérgico/alérgica).
8. **Lessons work:** in each study mode (Cantonese only, Mandarin only, both, Spanish only, all three) the topic page, each phrase page, the conversation, the quick check and the ChatGPT links work; no console errors; phone and desktop layouts hold.
9. **Safety:** over-the-counter help only. No dosing numbers beyond the pharmacist's generic "twice a day, after meals"; the topic ends by pointing to a doctor if it doesn't improve.
10. **Build clean:** `npm run build:data` reports no errors and no new reading warnings; `npm test` passes.

## Reference bar

A good phrasebook's pharmacy page (coverage), HelloChinese / SpanishDict lesson quality (naturalness, notes), Pleco-level accuracy of readings.

## Checks the critic runs

- `npm run context:report` and `npm test`.
- The app at the URL given, with `?study=yue`, `cmn`, `yue,cmn`, `es`, `yue,cmn,es`: the travel scenario, the pharmacy topic, each new phrase page and the conversation.
- A teacher read of every new line in each language.

## Verdict

WIN, LOSE (numbered fixes, most important first, each marked BLOCKING or NIT), or UNJUDGEABLE (why).

## Rounds

| Round | Date | Verdict | Main fixes |
| --- | --- | --- | --- |
| 1 | 2026-12-09 | LOSE | Linked hear-allergies (from since-yesterday) and hear-see-doctor (from how-take); dropped the dosing interval from note_es; 仲有啲咳; 您这种情况多久了; 前兩日; named 藥房 for Cantonese-only learners. |
| 2 | 2026-12-09 | WIN | Named 药店 / 藥局 for Mandarin-only learners; Jyutping for 今朝. Not taken: a "you can try this one" line (would push the conversation past 8 lines); a fever line. |
