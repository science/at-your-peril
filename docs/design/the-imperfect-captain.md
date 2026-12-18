# The imperfect captain

**Status:** steps 1 to 4 built (2026-12-18, batteries worktree, T85); steps 5 to 7 from the review of the user's
fight (`docs/review/vigilante-fight-analysis.md`) to come. Direction: the user,
passed on by the coordinator (define-captain-chart-design), item (a) of 48's queue: "the captain never makes
mistakes... the seeming perfection to which this ship maintains that range seems unrealistic for the period". Wanted:
errors in his range-keeping and timing by his character, slow reactions, misjudged distances, the occasional missed
stay, all from his own dice, with the first command's demos still winning at their seeds.

## Why he was perfect

The coded captain (`src/orders/captain.ts`, `routines.ts`) looks every two seconds at the truth of her (`sightOf`
gives the truth while she is in sight), and, to fight on her beam, hands the master's station keeper a bearing and a
range (`keep-station`). The keeper is the same code as our master's and holds the station to a few metres. So the
range was the rules' range, held exactly, and changed only when the rules' range did.

## What is built

1. **He judges the range by eye.** A captain with a character has an `eye`, drawn between 0.05 and 0.2: the
   spread of his error as a share of the range (ESTIMATE: by her look, or a masthead angle with the sextant, at three
   to six cables). He judges again every 30 s, his error drifting with a time constant of three minutes
   (`rangeJudgement`, `JUDGE_EVERY`, `JUDGE_TAU`). His routine and his guns go by the range as he judges it: the
   station he gives is where he believes his range is, and he opens fire, and loads grape, by his judgement. His
   reflexes (hauling off inside the half-cable limit, or about to be) still go by what is before his eyes.
2. **He is slow to act on a change.** A `react`, drawn between 5 and 30 s: a change he wants within the plan he
   has (a new heading, a new station) is given when his delay is up, as things then stand; the delay about his figure
   by a lognormal spread of 0.5. The first orders of a plan are given at once (he has thought it over), and so is
   anything urgent (a buoy or a boat to clear, hauling off). He gives the station again only when it moves by a tenth
   of the range (`STATION_STEP`): without that, every fresh judgement moved it some tens of metres, her keeper was
   always trimming, and the gun-brig struck in the straight fight at two seeds in eight against five.
3. **The occasional missed stay.** About one tack in seven (`STAYS_MISHANDLED`, 0.15) of a French captain's is
   mishandled: the spanker boom is not hauled amidships as the helm goes down (`ManoeuvreState.spankerLeft`,
   `src/crew/manoeuvres.ts`), so it is taken on its wrong face as her head comes to the wind and pushes her back
   (Luce, "Tacking"). `judgeHands` in `captain.ts` draws it once a tack, while the hands go to their stations, from
   dice of his own for it (`world.umpires["stays:<id>"]`), so a tack drawn moves none of his other choices; never in
   a forecast. Tried again, the spanker is seen to. Measured in force 3 and 4, close-hauled under plain sail, six
   seeds each: the gun-brig misses stays at every mishandled tack and is round in 8 to 11 minutes instead of 2 or 3;
   the lugger misses at about two in three; the Thames frigate, whose spanker is small beside her square sails, is
   only some seconds slower. Hauling the main yard too soon was tried first and changes nothing in this model: at
   "mainsail haul" the after yards are only trimmed to the wind, which they already were.

4. **The range he means, settled** (the review's item 1). Weighed each look, it flickered: in the user's fight the
   escorts' draw switched it between four cables and two six times in two minutes. `settledRange` in `routines.ts`
   takes a plan's first figure at once and a new one only when the rules have given it for `RANGE_SETTLE` (20 s)
   times his hold figure. Captains without the imperfect figures are exact as before.

His dice are his own (`world.umpires["captain:<id>"]`, `captainDice` in `routines.ts`), so no other draw moves. The
two figures are drawn after the others in `drawCharacter`, so each captain's earlier figures are as they were. A
captain without a character, or with one made before these figures (par's Apollo, most tests), is exact as before.

## Measures (2026-12-18)

- **The sham fight's demo script,** seeds 1 to 12: accomplished at 8, against 7 just before. Seed 1 still plays.
- **The coded matches,** seeds 1 to 20: the Circe beaten at 19, the Apollo at none (seed 18 ends with the powder
  spent at 10:37); just before, the Apollo was beaten at seed 15.
- **The straight fight in real damage** (`first-command-strategies.test.ts`), seeds 1 to 8: the gun-brig strikes
  within three hours at 4, 5, 6 and 8, against 3, 4, 5, 7 and 8. The test moved from seed 3 to 8.
- **The lugger under the commodore's orders** (`escorts-together.test.ts`), seeds 1 to 8: never on the wrong side;
  on the quarter longer than when each fights alone at 1 and 7, against four seeds before. The test moved to them.
- **The first command's demos** (`first-command-demo`, `first-command-real`) win at their seeds unchanged.
- **With the missed stays (step 3):** the demos, the strategies, the sham fight's demo and the coded matches pass
  at their seeds unchanged. The lugger's time on the quarter, seeds 1 to 8: longer than alone at 1, 3 and 5, never
  on the wrong side; the test moved to seed 1 for both checks.

## Decided here (for the user to overrule)

1. The bounds of his eye (0.05 to 0.2 of the range) and of his slowness (5 to 30 s), the half minute between his
   judgements and their three minutes' drift, and the tenth of the range he lets pass: ESTIMATES.
2. His reflexes are not slowed and do not misjudge: hauling off inside the half-cable limit stays exact, so the
   imperfect captain does not foul the player more often.
3. The test of our shots' being noted between the convoy's looks (`escorts-press.test.ts`) holds both escorts'
   captains exact: with their errors the Vigilante drifts out of our arc and rightly takes us for slack.
4. So does the test of the gun-brig's chase gun (`coded-chasers.test.ts`): placed at three cables, the least range
   for chase guns, a captain who judges it less sees no chase, and placed further off she never comes up with us.
5. One tack in seven mishandled, the same for every French captain and not by his character: ESTIMATE. Our own
   master never mishandles a tack; the player's ship misses stays only by the physics.
6. The settling time of his range, 20 s times his hold figure (40 to 80 s): ESTIMATE. The lugger's checks in
   `escorts-together.test.ts` moved to seed 5 (seeds 1 to 8: never on the wrong side; on the quarter longer than alone
   at 3 and 5).
7. Light airs (the review's item 3): under two knots of way, further than a cable and a half from her, no turn for a
   rake and up to five minutes standing on for way before a tack, rather than no tack at all (that stranded him on one
   tack in force 2): ESTIMATES. The first command's warning-shot test moved to seed 3 (it takes her at 3 and 11 of 1
   to 12), the straight fight to seed 7 (the gun-brig strikes within three hours at 7 alone of 1 to 8, against 4, 5,
   6 and 8 before), and the lugger's checks to seed 8.
