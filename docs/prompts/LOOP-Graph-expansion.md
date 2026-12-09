# Expansion graph: Learn Chinese → Learn Languages (Phase 2)

The master graph for Phase 2 (see the Phase 2 section of docs/PLAN.md). Each node is a milestone; each milestone is
drained by the loop named on it. Run nodes in order; a node starts only when every arrow into it is green.

```
                     ┌──────────────────────────────────────────────────────────────┐
                     │  L0 Rebrand + rename folder         [LOOP-Milestone]         │
                     └───────────────┬──────────────────────────────────────────────┘
                                     ▼
                     ┌──────────────────────────────────────────────────────────────┐
                     │  L1 Language registry + "study which languages" picker       │
                     │     (Chinese only; Cantonese alone / Mandarin alone / both)  │
                     │                                     [LOOP-Milestone + LOOP-Behavior]
                     └───────┬───────────────────────────────────────┬──────────────┘
                             ▼                                       ▼
        ┌────────────────────────────────────┐   ┌──────────────────────────────────────┐
        │ L2 Spanish pronunciation engine    │   │ L3 Spanish content for all 211       │
        │    syllables, stress, IPA          │   │    phrases + 21 conversations        │
        │                      [LOOP-TDD]    │   │              [LOOP-Graph-content-es] │
        └────────────────┬───────────────────┘   └──────────────────┬───────────────────┘
                         └──────────────────┬───────────────────────┘
                                            ▼
                     ┌──────────────────────────────────────────────────────────────┐
                     │  L4 Spanish in the UI: card, word sheet, rows, conversations,│
                     │     quiz, Sounds guide, settings                             │
                     │                                     [LOOP-Milestone + LOOP-Behavior]
                     └───────────────┬──────────────────────────────────────────────┘
                                     ▼
                     ┌──────────────────────────────────────────────────────────────┐
                     │  L5 ChatGPT: Spanish pronunciation + grammar, single-language│
                     │     prompts                   [LOOP-TDD → LOOP-Behavior]     │
                     └───────────────┬──────────────────────────────────────────────┘
                                     ▼
                     ┌──────────────────────────────────────────────────────────────┐
                     │  L6 Progress per language, badges, diary, dashboard card     │
                     │                                     [LOOP-Milestone]         │
                     └───────────────┬──────────────────────────────────────────────┘
                                     ▼
                     ┌──────────────────────────────────────────────────────────────┐
                     │  L7 Final polish, README, screenshots, final critic          │
                     │                                     [LOOP-Milestone]         │
                     └──────────────────────────────────────────────────────────────┘
```

## How to drain the graph

1. Read docs/PLAN.md (Phase 2), AGENTS.md and gauntlet/state.json. Resume at the first node whose status is not `won`.
2. Run the node's loop(s). Inner loops (TDD, content, behavior) run inside the milestone's Build/Verify steps.
3. A node is **green** when its loop ends in WIN and its commits are pushed to `origin main`
   (git@github.com:Siphon880gh/learn-languages.git). Record each round in gauntlet/state.json.
4. Move to the next node without asking. Keep commits small and spaced (one logical change each).

## Verification used across the graph

| Kind | Tool | Where |
| --- | --- | --- |
| Test-driven (red → green → refactor) | `node --test` | LOOP-TDD: engines, prompt builders, parsers, quiz generators |
| Content checks | `node scripts/build-data.mjs --check`, content tests | LOOP-Graph-content-es |
| Behavior-driven (Given/When/Then) | Playwright checks in `scripts/smoke.mjs` | LOOP-Behavior: every user-visible behavior |
| Screenshot review | `node scripts/smoke.mjs --shots`, then read every new image | LOOP-Behavior: layout, wrap, dark mode, phone, iPad |
| Live ChatGPT | headful Playwright: click the real button, the `?m=` prompt sends logged out, the answer is read | LOOP-Behavior, at most 2 runs per milestone |
| PHP compatibility | `bash scripts/verify.sh` (php -l and smoke on 7.4 and 8.x) | every milestone |
| Fresh critic | a subagent with only CRITIC.md, the screenshots and the URL | every milestone |

## Stop rules (the only reasons to stop)

- **Verification fails and the fix fails four rounds in a row** on the same node: stop, report the failing check and output.
- **Human verification is required** (listed per node in PLAN.md; for example deploying to the server). Do everything else first, then stop with a short list.
- Otherwise do not stop, do not ask, and do not summarize mid-graph: drain to L7.
