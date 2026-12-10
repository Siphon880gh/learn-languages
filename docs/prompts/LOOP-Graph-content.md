# Content loop (phrase packs)

```
outline topics ──► author phrases ──► build --check ──► reading cross-check ──► thinness check ──► commit
                         ▲                 │                    │                     │
                         └─────────────────┴────────────────────┴─────────────────────┘ (any failure)
```

1. **Outline** the scenario's topics around real moments (arrive, ask, answer, problem, leave). Hospital: interpreter phrase first, basic care only.
2. **Author** the situation in context/*.txt (`en`, `who`, `replies`, a neutral `note`) and each language in languages/<id>/*.txt (superseded by `.agent/skills/content-gauntlet/`): `en`, `yue` (Traditional | Jyutping), `cmn` (Simplified | Pinyin with numbers), a `note` on usage or politeness, `who: them` for things you will hear, and `replies:` links. Register: polite by default (您 in Mandarin for elders, patients and customers).
3. **Build check**: `node scripts/build-data.mjs --check`. Every Han character needs exactly one valid syllable; Traditional and Simplified must align.
4. **Reading cross-check**: `npm run build:data` prints any reading that to-jyutping or pinyin-pro does not list (sandhi for 一/不 and Cantonese changed tones are allowed). Fix or justify every warning; data/warnings.txt must end up empty.
5. **Thinness check**: `npm test` (content tests: 4+ topics per scenario, 6+ phrases per topic, notes on every phrase, replies present). Each topic should have both "you say" and "you'll hear" lines.
6. **Commit** one scenario per commit.
