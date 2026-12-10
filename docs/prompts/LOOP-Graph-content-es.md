# Content loop: Spanish (phrase packs)

Adds Spanish to every phrase and conversation (now in `languages/es/*.txt`, keyed by the ids in `context/*.txt`), one scenario per pass. For new content use `.agent/skills/content-gauntlet/`.

```
translate scenario ──► build --check ──► engine check ──► register + naturalness review ──► thinness check ──► commit
         ▲                  │                 │                       │                          │
         └──────────────────┴─────────────────┴───────────────────────┴──────────────────────────┘ (any failure)
```

1. **Translate** each phrase as `es: <Spanish>` with an optional `note_es:` (usage, register or a regional difference).
   Write natural, spoken Latin American Spanish (Mexico/US as the default). Use *usted* for elders, patients and
   customers; *tú* with peers and children, the same register choices as 您 in Mandarin. Mark Spain differences in
   `note_es` (*vosotros*, *coger*, *móvil/celular*). Conversations get an `es:` line under every line.
2. **Build check:** `node scripts/build-data.mjs --check`. Every phrase and conversation line has `es`; ¿…? and ¡…!
   are paired; no stray English.
3. **Engine check:** every Spanish word must syllabify and get a stress position from `assets/spanish.js` with no
   fallback warnings; data/warnings.txt ends empty.
4. **Review** in a fresh subagent context: a Spanish-teacher critic reads the scenario's English and Spanish side by side
   and flags anything unnatural, too literal, wrong register or wrong for the setting (clinical safety in hospital).
   Fix every flag or justify it in `note_es`.
5. **Thinness check:** `npm test` (content tests: every phrase has `es`; every hospital phrase keeps the interpreter
   framing; notes present).
6. **Commit** one scenario per commit.
