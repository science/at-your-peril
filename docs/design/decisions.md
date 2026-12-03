# Decision Log

Newest first. Each entry records what was decided and why, so later sessions don't reopen
settled questions.

## 2026-12-03

- **Repo name `at-your-peril`.** It comes from the closing formula of an Admiralty commission,
  and it reflects the central mechanic of answering for your orders. Repo is public for now;
  the owner may make it private later.
- **Methodology** is copied from `science/ai-translator` and `science/HotTubController` (TDD
  red/green, unified test script, DRY). See `docs/references/README.md`.
- **Scale:** one ship and one captain's career.
- **The player is the captain, not the sailing master.** Orders are given at the level of
  intent, and execution is handled by officers whose skill matters. The sailing model is
  mid-fidelity underneath. Captain and officer stat blocks modify how the simulation behaves
  (pointing angle, speed on certain points of sail, tack reliability).
- **Orders and accountability are the central mechanic.**
- **Time is real time with pause,** with fixed compression rates and *advance to the next
  significant event*. Interrupts call for a decision: stay the course or belay the order.
- **Presentation is a text prototype first,** then a first-person view from the quarterdeck.
  The simulation must not depend on presentation.
- **Engine:** deterministic coded simulators, operated by an AI game master through typed
  tools. GM decisions are logged and repeated patterns are promoted into a typed decisions API.
  See `engine-plan.md`.
- **Stack (proposed, pending confirmation):** TypeScript, Vitest, Anthropic TypeScript SDK for
  the GM.
