# Behavior loop (BDD + screenshots)

For every user-visible behavior. Each behavior is written as Given / When / Then, automated in
`scripts/smoke.mjs`, and checked visually from screenshots.

```
write scenario ──► automate in smoke.mjs ──► run (RED) ──► build ──► run (GREEN) ──► screenshots ──► read every image
      ▲                                                                                                    │
      └──────────────── any check fails, or an image shows a layout/legibility problem ◄───────────────────┘
```

1. **Scenario.** Example: *Given* a learner who chose "Spanish only", *When* they open a phrase page,
   *Then* only the Spanish card shows, and it has Listen, Slow, Practice with ChatGPT and Explain the grammar.
2. **Automate** it as a `check(...)` in `scripts/smoke.mjs`. Run it and watch it fail first.
3. **Build** until it passes on PHP 7.4 and 8.x (`bash scripts/verify.sh`), with no console errors.
4. **Screenshots.** `node scripts/smoke.mjs --shots` at desktop 1280, iPad 820, phone 375 and dark mode, for every
   language selection the milestone touches (Cantonese only, Mandarin only, both, Spanish only, all three).
5. **Read every new image.** Check: nothing overlaps or wraps badly, targets are at least 44px, tone and stress are never
   shown by colour alone, the selected languages and only those show, and equal weight when several show side by side.
6. **Live ChatGPT** (only when the milestone changes a ChatGPT button): headful Playwright clicks the real button,
   follows the new tab, waits for the logged-out answer and saves `docs/screenshots/chatgpt-*.png`. At most 2 runs.
7. **Four failed rounds** on the same scenario: stop and report it with the failing output or image.
