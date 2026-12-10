# The captain's view: questions and issues for the user

Kept by the `captains-view` session while it builds `docs/design/the-captains-view.md` overnight
(from 2026-12-09). Each item says what was decided in your absence, so the work did not stop,
and what you might want to change. Newest at the bottom.

## Your answers to the plan's open questions, and what was done with them

1. **Par left alone.** Done: nothing in this build changes par, the smart ways or the opposing
   captain. Your UAT from the deck decides how much harder the game is.
2. **The glass at gain 8.** Done as planned. Your idea of better glasses (and compasses, chart
   instruments) bought with prize money is noted as the captain's own kind of progress: the
   player gains skill, the captain gains tools. It is not in this build. It would fit the
   career save the first command is building. Say if you want it written into the roadmap now.
3. **Smooth pictures at high rates.** You understood the question rightly. The answer is yes, and
   it is cheap. Each frame says where everything is, its heading and heel. The page keeps the
   last two frames and draws positions between them at the screen's own rate. Nothing extra is
   computed in the simulation. The plan now says the page does this at every rate, and the
   "above ×5" rule is gone. At ×20 the frames arrive about ten times a second of wall time, which
   is plenty to draw between.

## Decided while building

- **CV2: the old 4-mile rule kept exactly for the existing levels.** A world that does not name
  its visibility gets 4 miles. Things under 5 m (buoys, rafts, casks) are still lost at 2½ miles.
  The horizon never binds at those distances, so the golden check showed every scenario unchanged.
  New levels (`thick-weather`, the first command) name their own visibility and get the horizon.
- **CV2: heights of eye are estimates until rig geometry exists.** The officer of the watch's eye
  is 1.7 m above a deck one tenth of the waterline length above the water (about 5.9 m on the
  Apollo). The masthead lookout is at 65% of the truck's height (about 31 m). The truck is 1.2
  times the highest sail's centre (about 48 m). The research note and the rig geometry (CV6) will
  replace these.
