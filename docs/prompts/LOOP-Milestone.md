# Milestone loop

Run once per milestone in docs/PLAN.md. Graph:

```
plan ──► build ──► verify ──► critic ──► WIN ──► commit + push ──► next milestone
           ▲          │          │
           │        fail       LOSE (round < 4)
           └──────────┴──────────┘
                      LOSE x4 or UNJUDGEABLE ──► escalate to Weng
```

1. **Plan.** Read docs/PLAN.md, AGENTS.md and gauntlet/state.json. Write the milestone's acceptance list (user-visible behaviors, each checkable in the browser or by a test).
2. **Build** with `BUILDER.md`. Keep PHP 7.4-compatible, ES5 in assets/, content in content/*.txt.
3. **Verify** with `bash scripts/verify.sh` and `node scripts/smoke.mjs --shots`. Add smoke checks for every new behavior. A failure goes straight back to Build; it does not count as a critic round.
4. **Critic** with `CRITIC.md` in a fresh context: only the screenshots, the running app URL, the acceptance list and the bar. Verdict WIN / LOSE / UNJUDGEABLE with numbered fixes.
5. **Fix** the LOSE items, then repeat 3–4. Record each round in gauntlet/state.json.
6. **Ship**: small, spaced commits (one logical change each, no AI co-author line), `git push origin main`, update docs/PLAN.md (✅ + date) and the README if behavior changed.
