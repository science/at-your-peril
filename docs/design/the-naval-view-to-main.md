# Bringing the Naval View to Main

**Status:** pieces 1 to 3 landed together 2026-12-22 (T194), on the user's judgement that day. The user decided pieces 4 and 5 the same day: this view opens by default, and the old one is kept (T201). The view itself is `the-naval-view.md`.

## What would come

- **New, and touching nothing of today's:** `tools/deck/src/fine/` (35 files, about 3,900 lines); its tests, `test/deck/fine-*.test.ts`; the tools that record, film and measure
  (`tools/deck/fine/`).
- **Changed files of today's page,** ten: `main.ts` (223 lines added, 36 taken away), `ship3d.ts` (131 and 44), `figures.ts` (33 and 24), `flags.ts`, `rigging.ts`, `feed.ts`, `sound.ts`, `land3d.ts`, `fittings.ts`, `projected.ts`.
  Most of it is a second path taken only when the new view is asked for.
- **Shared by both views, so to be read with most care:** `stepMan` in `figures.ts`, the one rule for where each of her people stands, taken out of `buildCrew` so that both views' people obey it.
- **Nothing in `src/`,** and nothing in the frame.

## What it weighs

- In the repository: 1.3 MB for the people (`people.bin`, made by our own scripts) and 0.6 MB of recorded days for the tests of the eye. The fight (2.1 MB) can be recorded again and need not be kept.
- To the player: 1.3 MB more to fetch, and only if the new view is opened.

## Licences

three.js (MIT, already used, now also for its AgX curve); MakeHuman's base body (CC0), from which the people are made; David Hoskins's noise functions (MIT, his notice in `glsl.ts`). Methods from papers, and small formulas in common use, are listed in the design page. No pictures, models or recordings by anyone else.

## Tests

The whole suite was run on this branch at c208e724, 2026-12-22: 12,422 passed, 90 skipped, none failed, types clean. The browser tests, 49 of today's view and three of the new, were run after it: 52 passed, once the
new view's first picture was allowed more than 30 s (drawn by the processor on a busy machine it takes 27 to 31). This branch began at 194e9fb0, so the suite must be run again on top of main as it then is. The new view's rules are unit tested; its
look is not, and cannot be: it is judged from fixed views and films. One browser test opens it, sees that it draws, and gives it an order; it asks for the plain grade, whose sky is half the size, and takes about a minute without a graphics card. `./scripts/test.sh deck` runs it with the others.

## In what pieces

1. **The shared rule,** `stepMan`, with the small openings in `ship3d.ts`, `rigging.ts`, `flags.ts` and `fittings.ts`. Today's view must look the same after it. This is the only piece that can harm what the user has now.
2. **The view, silent and by request only** (`?view=new`): sky, sea, ship, people, guns, harm.
3. **The sound,** once a person has listened to it.
4. **The switch:** the new view by default, today's by request, once it has been played for a week.
5. **Today's view taken away,** or kept for weak cards. The user's choice.

## What will need care

- When this was written, the ten changed files were the same in the main checkout as where this branch began (194e9fb0). If main changes `main.ts` or `ship3d.ts` first, those are where it will conflict.
- The tests of other sessions that read `__deck` are kept to; `sceneOf` is added to it.
- It has been timed on one machine, an RTX 3070 Ti with an i7-12700K. It takes about twice the processor's time that today's view does. A laptop's own graphics should be tried before piece 4.
- Two faults of today's view were found and left alone: the smoke of our own close broadside is drawn at the enemy, and the picture stays behind after a hitch.
