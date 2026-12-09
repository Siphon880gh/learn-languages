# TDD loop (engines and helpers)

For code with a clear input → output: the Spanish syllable/stress/IPA engine, prompt builders, the content parser,
quiz generators and the language registry.

```
write failing test ──► run (must be RED) ──► smallest code to pass ──► run (GREEN) ──► refactor ──► run all tests
        ▲                                                                                        │
        └──────────────────────── next case from the golden list ◄──────────────────────────────┘
```

1. **Golden list first.** Before any code, write the cases in the test file, hard ones included. For the Spanish engine
   that means at least 150 words: diphthongs and hiatus (*día, ciudad, país, oído*), triphthongs (*Uruguay*),
   *qu/gu/güe/güi*, *ll* and *y*, *rr* and initial *r*, *x* (*México, taxi*), *h*, consonant clusters (*tl* in *atlas*,
   *bl/br*), written accents vs default stress (*llano/grave/esdrújula*), monosyllables with diacritics (*tú, sí, más*),
   and punctuation (*¿ ¡*).
2. **Red.** Run `npm test` and see the new test fail for the right reason. A test that passes before the code exists is wrong.
3. **Green.** Write the least ES5 code in `assets/` (UMD, like `romanize.js`) that passes.
4. **Refactor** with all tests green. No PHP 8-only syntax, no build step.
5. **Repeat** until the golden list is done, then run `bash scripts/verify.sh`.
6. **Four failed rounds** on the same case: stop and report the case, the expected and the actual output.
