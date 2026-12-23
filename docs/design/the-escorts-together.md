# The Escorts Together: the Vigilante and the Furet Fighting as Consorts

Ticket T71 (`tickets.md`). An exploration behind a switch: `--escorts coordinated` changes how the first command's
two escorts fight; `--escorts as-now`, the default, leaves the game exactly as it is. The user decides after the
measures whether it becomes the game.

The research is in `docs/references/escorts-together.md`.

## The user's direction (2026-12-15)

Playing the first command, the user saw the Furet keep far back behind the Vigilante: "Tactically the Furet should
be able to sway the fight if it could work outside of the stronger warship and get behind the English sloop where
its lighter guns do more damage."

The ticket's terms:
- The brig engages at long-gun range, outside the carronades' reach, holding the sloop's broadside.
- The lugger works to the sloop's quarter or stern, out of her broadside's arc, and rakes at long-gun range.
- The lugger hauls off if the sloop turns her broadside on her; the brig then closes, to take the sloop's attention
  back.
- The coordination is only what the period had: orders agreed before the action (the brig's captain is the
  commodore), the brig's flag signals, read as the prize masters' signals are, and each captain's own judgement
  from what his own ship sees (`sightOf`). No shared truth between them.
- The player must keep the counter of beating them one at a time.

## What the game does now

From the code as it stands at f0d3e9d:

- **Two captains, each alone.** Each escort has her own coded captain (`createCaptain`, `src/exercise/first-command.ts`
  near line 87), with the sloop as his enemy. The brig's captain is eager; the lugger's is careful. Each learns of
  the sloop by his own sight and hearing (`knowEnemy`, `src/orders/convoy.ts`), hoists his own colours and beats to
  quarters, and then chooses his plans by the labelled rules (`captain-rules.ts`), with no thought of the other.
- **Why the Furet hangs back.** Not, in an ordinary fight, the order to keep station two cables astern of the brig:
  that order is given only after an escort has lost the sloop and given up searching (`giveUpSearch`, `captain.ts`).
  What keeps her back is:
  - her careful temperament: her range is about four and a half cables (`rangeFor`), and she prefers to stand off;
  - her guard over the merchants in her care (`coverGuard`, `routines.ts`): more than half a mile from them and
    she steers back to lie between them and the sloop;
  - her sprung mainmast: the main lug and its topsail are lost, so she is slow.
  Since T67 she does go in once the sloop is clearly hurt (the Furet joins the brig at seed 1 of the demo).
- **Signals between them: none.** The brig's three signals to the convoy (close on me, make for the fog, every man
  for himself) are read only by merchants, and read at once. The prize masters' signals are real hoists
  (`signals.ts`: `makeHoist`, `legible`, the noticing and reading times, fog, edge-on flags); that machinery can
  carry the brig's signals to the lugger.
- **Firing past a friend.** A ship holds her fire when a friend lies in the line of fire up to two cables beyond the
  target (`fouledBy`, `firing.ts`). A lugger directly beyond the sloop from the brig silences the brig.
- **The guns.** The Pelican's carronades reach about 3 cables (560 m, the first graze at one degree) and bear only on
  her broadside, 45 degrees either side of the beam; her two long sixes are bow chasers. The brig carries six long
  French sixes a side, the lugger four; both reach about 5.3 cables (985 m). Between 3 and 5.3 cables the escorts'
  guns tell and the sloop's broadside does not.

## What the period did

In short (the research note has the sources):
- The method is attested in action, not in a written order. *Guadeloupe* (1811) fought the brig-corvette *Tactique*
  close alongside while the xebec *Guêpe* "took a safe, but at the same time very effective part, by raking the
  Guadeloupe astern". *Seagull* (1808) was held by the brig *Lougen*, who knew "a long range suited her best",
  while gunboats lay on each quarter and "raked the Seagull at every shot".
- Consorts agreed their plan beforehand (*Arrow* and *Acheron*, 1805), or a captain raked on his own initiative
  (Boscawen's article VIII, 1759: "to distress the enemy by raking").
- Long guns against carronades favour long range: carronades "at long ranges are no match for long guns, even of
  much smaller calibre" (Douglas).
- The answer is to keep the broadside on the raker by turning and to keep way: *Hawk* wore to deny a brig the rake;
  *Seagull*, becalmed with her sweeps shot away, could not turn and was lost.
- An escort does not chase out of sight of the convoy (Regs 1790, "Of Convoys").
- The smaller consort tended to keep her safe place, or leave first.

## The tactics

### Before the action: the commodore's orders

The two escorts lie hove to together at the start, a quarter of a mile apart. Under `--escorts coordinated` the
brig's captain, as commodore, has given the lugger her orders before the day begins, as *Arrow* and *Acheron* agreed
theirs. They are held in each captain's mind (`Captain.consort`), not in any shared state:
- **The brig holds.** He engages the enemy at long shot on her beam, outside her carronades, and keeps her
  broadside on himself. He keeps the convoy's guard.
- **The lugger rakes.** She works to the enemy's quarter on the side away from the brig, outside the broadside's arc,
  and rakes her from there at long shot. She keeps out of the enemy's broadside: if it is turned on her, she hauls
  off and the brig closes. She is freed of the convoy's guard while the brig keeps it, but does not go beyond sight
  of the brig.
- **When one strikes,** the other fights on alone by the rules as now; the lugger since T171 as the weatherly one
  ("The weatherly one", below).

These orders change nothing until the escorts know the enemy (`knowEnemy`): no fire under false colours, no fire
before their own colours are up, as now.

### The brig's part (the holder)

- **His range is long shot:** between the carronades' reach with a margin and his own long reach, about 4 cables
  (`HOLD_RANGE`, an estimate: 1.25 × her carronade reach, no more than 0.85 × his long reach). His plan is
  `engage-abeam` at that range, on her beam on his side.
- **He draws her back.** When he sees her turn on the lugger (by his own sight of both: the lugger within the
  sloop's broadside arc and within her carronades' reach and a margin, or the sloop closing the lugger), he closes
  to two cables on her beam, inside her carronades, to take her attention. He holds it until the lugger is clear
  (out of the sloop's arc, or beyond her reach), then opens to long shot again.
- **Signals.** He makes two signals to the lugger, hoisted and read by the prize masters' machinery, so smoke, fog,
  range and an edge-on flag delay or deny them:
  - "Take your station on the enemy's quarter": once, when he engages, and again after a recall;
  - "Close the commodore": when the lugger is badly hurt (her men out as he sees them, or her rig), or the convoy's
    guard needs her. She then comes under his lee and fights by the rules as now.
- **All else as now:** his strike, his pressing a beaten sloop, his retaking prizes.

### The lugger's part (the raker)

- **Her station** is on the sloop's quarter, about 150 degrees from the sloop's bow on the side away from the brig,
  at long shot (between 3.5 cables and her long reach). On that side the sloop must choose which broadside to fight,
  and the brig's shot does not carry towards the lugger.
- **She rakes from there.** Where she lies on the sloop's quarter her own broadside does not bear on her (the sloop
  is ahead of her beam). She yaws to bring it to bear, fires as the guns bear, and comes back to her station. When
  the sloop's stern is within 30 degrees of her line of fire (`iRake`), every gun that bears rakes her.
- **She hauls off** when the sloop's broadside bears on her within the carronades' reach and a margin, or the sloop
  is closing her within 4 cables. She opens the range on the slant (`haul-off`, as now), and returns to her station
  once the sloop's broadside is turned away, judged by her own sight.
- **She keeps in sight of the brig** and no more than two miles from him; beyond that she closes him.
- **Her strike** is the rules' as now. Her resolve drops by the same share when the brig is beaten.

### The player's counter

The counters the period knew, and the game must keep open:
- **Turn on the lugger.** She is slow with her sprung mainmast; caught within three cables she takes the carronades.
  The brig then closes on the sloop, where her carronades can answer him, so the sloop is fighting at her best range
  on both sides in turn.
- **Close the brig.** A sloop that runs down on the brig at once fights him close, inside his chosen range. The lugger
  needs time to reach a quarter that keeps moving.
- **Keep the broadside on the raker** by turning, as *Hawk* wore. Keep way on her: a sloop that heaves to or is in
  stays gives the lugger her stern.
- **Read his signals.** The brig's hoists are seen from the sloop, and the master or the first lieutenant may name
  one (a stretch, not in the first build).

## The weatherly one (T171, the user, 2026-12-21)

"The lugger will run and her best tactic is to run upwind, and fire ball at the chasing ship at the rigging and sails,
while trying to stay as far away as possible." So an escort who lies closer to the wind than the sloop by three degrees
and more (the lugger; never the brig, who lies six points as the sloop does) uses it. `src/orders/windward-fight.ts`; her
captain's state is `Captain.windward`, and none of the plans a live provider is asked about.

- **While the brig fights, she supports him** (`consort.ts`). Her station is the sloop's weather quarter, where one lies
  clearly to windward; else the quarter away from the brig, as above. When she sees the sloop press him (within a cable
  and a half, or in a raking position within her carronades' reach) she thinks again at once and stands to rake her,
  though the broadside is turned on her, until a fifth of her own people are out.
- **The brig struck, she runs:** close-hauled on the tack that takes her from the sloop, under all the sail she can carry.
  Round shot, laid high, from the guns that bear, while the sloop is within reach; with the sloop astern she shifts her
  after pair to the stern (`chasers.md`). She does not yaw to fire, look for a lost sloop, or try for a prize.
- **Alone with the brig still fighting** (`--escorts as-now`, or he is out of her sight) she keeps the weather gauge:
  outside the sloop's carronades and within her own long shot, coming down after her if she stands away.
- **Crippled** (a mast or the wheel gone, or a third of her canvas), or the sloop beaten, she fights by the rules as
  before.
- **Told** by the first lieutenant when she comes down on us to draw us off the brig (once each time, half an hour apart at
  least), and by the master when she will rake us, though it is the brig we fight (`rakesComing`, `lieutenant.ts`).
- **Told** by the first lieutenant once she lies close-hauled in sight: "The Furet's hauling her wind, sir: she means to
  keep the weather gauge of us." Her fire at our rigging is told by his word on any change of her shot or aim (T106).

Nothing here is tuned toward a wanted result (the user: "keep the physics and tactics as realistic as possible"): the
measure reports how often she gets away.

### The weatherly one, measured

`docs/review/lugger-first-measure.md` has the figures, over seeds 1 to 20 in real damage, before T177 and after it.
- **The brig first,** the sloop beats him and the lugger gets away: in 13 to 17 games of 20 by the three plans of that order.
- **The sloop to windward of her when he strikes,** she does not beat up towards it (mended 2026-12-22, found by the suite on
  staging): she lies as high as she can with the sloop no further forward than her beam, never with the wind abaft her beam, and
  hauls up again as the sloop draws aft.
- **The lugger first,** with round shot, makes par at 19 and then 15 of 20. So it is the demo's plan since T171. Chain at her
  first made par at 12 and then 13.
- **Hunted first she never considers standing off to windward,** since she counts as supporting the brig. Whether she
  should is a question for the user (`tickets.md`, T171).

## The lugger hunted (T205, the user, 2026-12-22)

"Her superior captain orders her to stay in the fight. But she should try to maneuver so that she is not alone in a running
fight - she will want to bring vigilante into the fight before she is done." So she does not stand off to windward, and:

- **She hauls off towards him.** Our broadside threatening her and the brig more than four cables from us (`SUPPORTED`), too far
  to support her, she opens the range on the slant that leads to him (`holderToJoin` in `consort.ts`, `openingCourse` in
  `routines.ts`). Either slant keeps us in her broadside's arc. She changes slants only if the one she is on leads away from him and
  the other lies thirty degrees and more nearer. That one in the wind's eye, she lies as near it as she can, if her guns would
  still bear. Before, she kept the slant her guns were bearing on, wherever it led.
- **He makes all sail to come up with her** (`comesUp`), when he sees her threatened and is himself beyond the reach of our long
  guns and his own; within either, he keeps his fighting sail. Before, he came on under his fighting sail.
- **As before:** he closes from four cables to two when she is threatened; after two minutes he signals "close the commodore",
  and she runs to him; too close aboard us she gets clear first; and raked by the stern she may well strike.

Measured in `docs/review/lugger-first-measure.md`, "Fourth".

## In the labelled rules' terms

The coordinated tactics are written as rules over `RuleFacts`, as the rest of the captain's choices are
(`captain-rules.ts`), so they can be scored and labelled like the rest:
- **`RuleFacts.consort`** (absent when the escorts are as now, and in every labelled situation, so the labels stay
  at 328 of 364): his role (`hold` or `rake`); where he sees his consort (her bearing and range from the enemy, from
  his own `sightOf` of each); whether the enemy's broadside bears on his consort and how near; whether it bears on
  him; whether the consort is recalled.
- **`rangeFor`:** the holder's range is long shot (`HOLD_RANGE`), or two cables while drawing her; the raker's is her
  station's range. Pressing, finishing (T67's winning) and the rules above them come first, as now.
- **`planOn`:** the holder engages abeam; the raker takes a new plan, `quarter` (her station, yawing to fire, and the
  rake when it offers), and hauls off by rule when the broadside is on her.
- **`coverGuard`** is the holder's alone under the orders.

## The switch

`--escorts as-now|coordinated` (default `as-now` in T71; `coordinated` since T72, the user's decision of 2026-12-16):
- in `npm start first-command` (`src/cli/args.ts`, `main.ts`) and `play.ts new` (`src/cli/play.ts`);
- kept in the command log's header beside the damage mode (`record.ts`'s `CommandLogHeader`, `session.ts`'s meta, the
  journal's start record), so `--replay` and `play.ts move` play the same; since T72 a log without it plays the
  default, and `as-now` is written;
- carried into the level as `World.escorts`; the first command's setup gives the captains their orders only when it
  is `coordinated`. Other levels ignore it.

With `as-now` nothing in the game changes: every scenario's golden hash is the same before and after
(`./scripts/test.sh golden save` on main, `golden check` on the branch), and the first command's demos, strategies
and real-damage tests pass unchanged.

## The measures

A harness, `scripts/escorts.ts` (run by `./scripts/test.sh escorts`), plays the first command at seeds 1 to 20,
with the escorts as now and coordinated, in umpires' and real damage, by the sloop's scripted plans:
- the demo script's ruse under French colours (`first-command-demo.test.ts`);
- the straight fight against the brig (`first-command-strategies.test.ts`);
- the counter: turn on the lugger first, then the brig.

For each game it reports:
- the outcome: both escorts beaten, the sloop beaten or taken, or neither by the time limit;
- the sloop's men out and her harm (hull, rig, guns), and each escort's;
- the fight's length, from the first gun to the second escort beaten;
- par (both escorts beaten and one merchant taken): met or not;
- the lugger's work: whether she reached the sloop's quarter (on station, outside the broadside's arc, within her
  reach), for how long, and how many of her shots raked the sloop;
- the signals made and read, and how long each took to be read.

Then a few games of my own with `play.ts`, as the user would play them, and the report in
`docs/review/escorts-together.md`: the figures side by side, what the escorts did, and what a player must do to beat
them.

The heavy runs are kept to batches of about ten seeds, as other sessions run matches on the same machine.

## Work breakdown

Each step red first, landed when green.

- **E0. This plan and the research note.**
- **E1. The switch.** `--escorts` parsed, kept in the header and the journal, carried into `World.escorts`; a replay
  plays the mode in its header. Tests in `test/cli/args.test.ts`, `play-harness.test.ts` and a replay test. Golden
  hashes unchanged.
- **E2. The orders before the action.** `Captain.consort` given to each escort at the setup under `coordinated`;
  `coverGuard` the holder's alone. Test: under `as-now` neither captain has it.
- **E3. The rules.** `RuleFacts.consort`, `HOLD_RANGE`, the holder's and the raker's `rangeFor` and `planOn`, the
  raker's haul-off and the holder's drawing her back; unit tests in `test/orders/captain-rules.test.ts`. The labels
  scored: 328 of 364 or better.
- **E4. The raker's routine.** The `quarter` plan: her station on the far quarter, yawing to fire, raking when it
  offers, keeping in sight of the brig. A test at sea (`test/orders/escorts-together.test.ts`): a sloop steering a
  steady course, the lugger reaches her quarter outside her broadside's arc and fires into her; turned on, she hauls
  off; the brig closes.
- **E5. The signals.** The brig's two hoists, read by the lugger through `signals.ts` (generalising `watchSignals`
  from the prize masters' to any maker and reader). Tests: read in clear weather, not read in fog beyond range or
  edge-on.
- **E6. The god view.** Each escort's role and station in its `doing` line, and the brig's signals as flags.
- **E7. The harness and the report.** `scripts/escorts.ts`, the seeds 1 to 20, the play, and the report.

## Decided here, for the user to overrule

- **The lugger's quarter is the one away from the brig.** One on each side is the period's (*Seagull*, the frigates
  against *Droits de l'Homme*), keeps the brig's shot from carrying towards her, and makes the sloop choose a
  broadside. The same side is the other choice: closer support, but the sloop's one broadside bears on both.
- **Long shot is about 4 cables** for the brig and 3.5 to 5 for the lugger: outside the carronades' reach in the game
  (3 cables). The period's carronade carried 830 yards at two degrees (Adye); the game takes one degree for a
  carronade's aimed reach, so this rests on that figure.
- **The orders are given at the start,** not by signal at the alarm: the two lie together, and a commodore gave his
  consort written orders before sailing. The signals carry only the changes in the fight.
- **The sprung mainmast stays.** The lugger is slow; whether she can reach the quarter of a sloop under way at all is
  one of the measures. If she cannot, the user decides whether she sails whole under the coordinated escorts.
- **No signals of the sloop's own about them,** and the officers do not name the escorts' plan in the first build.
- **The raker does not press a sloop that is only slack** (found building E4, 2026-12-16). As now, an escort that has
  fired on the sloop for five minutes without answer takes her for beaten and closes to board (press.ts). Closing an
  escort bows-on, the sloop's guns cannot bear, so in the straight fight both escorts pressed her before the first
  broadside and the orders never came into play. Under the orders the raker keeps her station against a slack sloop
  and presses only a beaten one; the holder still presses a slack one.
- **The recall ends** when she has lain five minutes clear of the broadside, or close under the holder's guns (within
  three cables of him), where the broadside bears on both and her station serves better. Without the second, a raker
  recalled beside an engaged holder stayed recalled for the rest of the fight. The holder does not recall her while he
  presses a sloop he takes for beaten.

## Open questions for the user (after the measures)

Answered 2026-12-16 (T72, `tickets.md`): the escorts together are the game, `as-now` kept behind the switch; the
Furet's mainmast is sound, always; the officer of the watch reports the brig's signals to the lugger as seen, never
stopping the game. The two decisions above (pressing only a beaten sloop, and the recall's end) were accepted. The
measures on the new default are in `docs/review/escorts-together.md`, "T72".

- Should the coordinated escorts become the game, for every seed or for some captains (a careful commodore, an eager
  one)?
- If the sloop beats them easily by turning on the lugger, should the lugger's captain be bolder, or the brig quicker
  to draw her back?
- Should the master or the first lieutenant read the brig's signals aloud ("The brig is signalling the lugger, sir")?
