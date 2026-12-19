# The enemy's nerve measured (K4), 2026-12-19

For the user's playtest of the first command with `--nerve` (`the-ships-company-plan.md`, K4; ticket T111). The first
command played by the sloop's two scripted plans, `ruse` and `straight`, over seeds 1 to 20, in real damage with the
escorts coordinated, once with nerve off and once with it on. Main at e045179 with K4's branch on top: K1 and K2 (our
nerve), the French companies from their drawn crews, and `strike.ts` reading their people. Our company is the game's
ordinary one (quality 0, belief 0). Nothing was tuned.

    npx tsx scripts/escorts.ts ruse straight --seeds 1-20 --damage real --escorts coordinated [--nerve]

## What changed with nerve on

- **Won:** ruse 18 of 20 off, 19 on (lost seed 13 both times; seed 16 lost off, won on). Straight 19 off, 20 on (seed
  17 lost off, won on). So nerve makes the fight a little easier for the player, as French crews that break help us.
- **The fights are shorter:** ruse median 56.8 minutes off, 49.7 on; straight 45.7 off, 42.5 on.
- **Our men out:** ruse mean 28.5 off, 24.8 on; straight 30.2 off, 30.4 on.
- **Par** (the ruse within the time): 12 of 20 both ways.

## The French crews

- **Why they struck,** of 78 strikes with nerve on: 36 for their people's nerve (ruse 20, straight 16), 40 for the men
  they were told were down, 2 for guns dismounted. With nerve off every one was for men or guns.
- **Their groups breaking** (sampled each minute; a group that broke in the minute she struck is not counted, as her
  nerve is cleared with her colours, so several "struck (nerve)" lines show 0 broke): the brig's in 24 of 40 games,
  32 groups in all; the lugger's in 11 of 40, 13 groups.
- Before `strike.ts` counted men gone below with the men told down, a first trial (12 games) found French groups
  breaking in most fights but every strike still by the tally: a gun-brig's quarter bill has a group for each pair of
  guns, and half her people below came far later than a third of her men down. So the men gone below now count as men
  lost to her captain, but for each group's core, and his resolve (eager or careful) still decides how many.

## Our crew

- A group of ours broke in 4 of 20 ruse games and 3 of 20 straight; at most two groups in a game. Ours flagged in 39 of
  40.
- **Our people mostly gone below** (half our men at quarters breaking or broken, at which the escorts would take the
  sloop for beaten, step 2 of the boarding below): reached in none of the 40 games at the ordinary company. 21's figures
  for K2 agree: at par a single gun crew breaks now and then, never half the people.

## Boarding, and a poor crew of ours

Then, on 21's boarding (main with K2's boarding shocks), K4's boarding rules: the sloop beaten when half her people
are below ("nerve"), an escort's boarders called away shaking her own people (`boardOrdered`), and boarders who do not
cross while half her people are below. Measured again with nerve on, the same 20 seeds and plans, with our company
ordinary and then poor under a hated captain (`--quality -2 --belief -3`, the worst 21 measured for K2):

- **Ordinary company:** every game came out as in the first run with nerve on (won 19 and 20, the same French strikes).
  The boarding rules decided nothing: no escort boarded with half her people below, and the sloop was never half below.
- **Poor and hated:** won 18 of 20 by the ruse (lost seeds 10 and 13) and 20 of 20 straight. A group of ours broke in
  18 of 20 ruse games and 15 of 20 straight, up to five groups in a won game. Both losses were by men struck down (60%
  of her complement), not by her people's nerve: **the sloop was beaten by nerve in none of the 40**, and in the
  ordinary company in none either. Our men out: mean 29.8 and 29.6. The French struck for nerve 30 times of 77.
- So at the game's ordinary company our people's nerve does not decide a fight, as the user asked ("our own crew can
  break at par sometimes": a gun crew breaks in about one fight in six); a raw and hated crew breaks often, but the
  fight is still lost by men down before the people go below.

## Not done yet, or not here

- **Our boarding an escort that has not struck** is not built (`compile.ts`'s BOARD_ARMED: "the boarders' work is for
  another day"), so the French "boarded" shock comes only when they board us.
- **The coded captain's choices.** In the first command an escort already presses a sloop whose guns fall silent (the
  slack rule, `press.ts`), which is how a French captain sees our people breaking; the sham fight has no boarding, so
  the plan's "close to board a crew that is wavering" has nothing more to read there yet.
- **Mission 3's prisoners rising** ("the enemy's nerve applied to prisoners", `the-fleet-is-out.md` phase 5) is a
  possible extension of K4, not built.
