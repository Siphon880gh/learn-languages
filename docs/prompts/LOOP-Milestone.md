# Milestone loop

Run once per milestone in docs/PLAN.md. Phase 2 milestones are ordered by `LOOP-Graph-expansion.md`. Graph:

```
plan ──► build ──► verify ──► critic ──► WIN ──► commit + push ──► next milestone
           ▲          │          │
           │        fail       LOSE (round < 4)
           └──────────┴──────────┘
                      LOSE x4, verification fails x4, or UNJUDGEABLE ──► stop and report to Weng
```

1. **Plan.** Read docs/PLAN.md, AGENTS.md and gauntlet/state.json. Write the milestone's acceptance list as
   Given/When/Then scenarios (user-visible behaviors, each checkable in the browser or by a test).
2. **Build** with `BUILDER.md`, using the inner loops the graph names (`LOOP-TDD.md`, `LOOP-Behavior.md`,
   `LOOP-Graph-content-es.md`). Keep PHP 7.4-compatible, ES5 in assets/, content in context/*.txt and languages/<id>/*.txt.
3. **Verify** with `bash scripts/verify.sh` and `node scripts/smoke.mjs --shots`, then read every new screenshot.
   A failure goes straight back to Build and counts toward the four-round limit for that check.
4. **Critic** with `CRITIC.md` in a fresh subagent context: only the screenshots, the running app URL, the acceptance
   list and the bar. Verdict WIN / LOSE / UNJUDGEABLE with numbered fixes.
5. **Fix** the LOSE items, then repeat 3–4. Record each round in gauntlet/state.json.
6. **Ship**: small, spaced commits (one logical change each, no AI co-author line), `git push origin main`, update
   docs/PLAN.md (✅ + date) and the README if behavior changed. Then go straight to the next milestone.
