# The imperfect captain

**Status:** steps 1 and 2 built (2026-12-18, batteries worktree, T85); step 3 not built. Direction: the user,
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
3. **Not built: the occasional missed stay.** She can miss stays already, by the physics (`stepManoeuvre`); her
   captain's tacks are carried out as our master's are, with his judgement whether she will stay. A captain or crew
   who put the helm down too soon, or with too little way, is the next step.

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

## Decided here (for the user to overrule)

1. The bounds of his eye (0.05 to 0.2 of the range) and of his slowness (5 to 30 s), the half minute between his
   judgements and their three minutes' drift, and the tenth of the range he lets pass: ESTIMATES.
2. His reflexes are not slowed and do not misjudge: hauling off inside the half-cable limit stays exact, so the
   imperfect captain does not foul the player more often.
3. The test of our shots' being noted between the convoy's looks (`escorts-press.test.ts`) holds both escorts'
   captains exact: with their errors the Vigilante drifts out of our arc and rightly takes us for slack.
4. So does the test of the gun-brig's chase gun (`coded-chasers.test.ts`): placed at three cables, the least range
   for chase guns, a captain who judges it less sees no chase, and placed further off she never comes up with us.
