# Sweeps: rowing her in a calm

Status: plan, 2026-12-18 (at-your-peril-ce), with the user's answers of the same day (passed on by the coordinator) in
"Decided". The user said yes after T98 (`tickets.md`, T97's report from 4b): "Sweeps
for brig-sloops, gun-brigs and luggers: yes, after T98, from a plan in the repo." The coordinator handed it to ce on
2026-12-18. Build after 4b's T98 and T105 measure has landed, so that this does not move the fight figures under it.

**Built 2026-12-18: S1 to S8**, but the deck page's drawing of the sweeps. S1 to S4, S6 and the god view's frame are on
main (the coordinator, passing on the user's word: "Build the parts of sweeps that can't move a coded fight now"); S5,
S7, the calm rules and the demo land on top of 4b's fight package, then the 20-seed measure of the first command in a
calm (the user's overnight go-ahead, 2026-12-18). "As built" at the end says what differs.
The research is in `docs/references/sweeps.md`.

## What the user asked, and why it matters

A brig-sloop, a gun-brig and a lugger carried **sweeps**: long, heavy oars worked by several men each through small
ports low in her side. In a calm, the sails do nothing and the rudder does nothing either, because no water passes it.
Sweeps were then the only way to move her or turn her.

In the first command this matters. The Albatross carries carronades, which hit hard close in and are weak at long
range. The French gun-brig *Vigilante* carries long guns, which reach further. In a calm today, the Albatross lies
where the wind left her, and a long-gun enemy at the right range can pound her with nothing she can do. That is the
*Seagull*'s fight of 1808: she swept in to close the Danish *Lougen*, who "knowing that a long range suited her best"
had opened fire from afar. Her sweeps were shot away, she could not turn, and she was lost.

## Today

- No class has sweeps. A ship becalmed lies still, or drifts with the tide.
- The master does not offer to get her under way when the wind is under a knot (`BECALMED` in
  `src/orders/officers.ts`): nothing would fill her sails, and he has nothing else to offer.
- The ship's boats can row (`src/orders/boat-officer.ts`, `OARS_KN`). A boat towing the ship is the tow
  (`src/orders/tow.ts`); towing by boats in a calm is not built and is not part of this plan.
- Work parties (`src/orders/parties.ts`) draw men from their stations. At quarters they come from the hands to spare,
  then from the gun crews, aftmost first. A gun crew under half its men cannot work its gun. The pumps and the bending
  of spare sails use them.
- A force from outside her, such as a tow line or a cable, is a **pull** (`ShipState.pulls`), summed in the sailing
  step with its turning moment about her centre (`src/sailing/step.ts`).

## The model

### Which ships

A class gets a `sweeps` entry in its `ShipClass`: how many sweeps, men to each, the minutes to get them out and to lay
them in, and her speed in a flat calm with every sweep manned. ESTIMATES, from the research note:

- **The Albatross brig-sloop:** 16 sweeps, 3 men each (48 men), 4 minutes out, 2 minutes in, 2 knots.
- **The gun-brig** (the *Vigilante*'s class): 12 sweeps, 3 men each (36 men), 3 minutes out, 1½ in, 1¾ knots.
- **The lugger** (the *Furet*'s): 12 sweeps, 2 men each (24 men), 2 minutes out, 1 in, 2½ knots. Luggers were light
  and built to row.
- **Not now:** the frigates, the cutter, and the chasse-marée merchants (the user: merchants not now).

### How the sweeps drive her

Sweeps out and manned, she has a forward push, a **pull** at her centre like the tow line's. The push:

- **is set per class** so that in a flat calm with every sweep manned she settles at her calm speed. A test calibrates
  it, as the sail tables are calibrated.
- **falls with her speed through the water**, to nothing at 4 knots. A sweep's blade pushes only while it moves aft
  faster than she moves ahead. So the sweeps add to the sails in a light air, and add nothing once the sails draw.
  This is the *Wizard*'s chase, where the *Requin* under sail alone drew away from her sweeping.
- **goes with the men.** Fewer men give less push. Her speed then goes with the square root of the men: half the men,
  about 0.7 of the speed. That is the *Pasley* out-pulled by a xebec with more sweeps and more men.
- **falls in a sea**, from full at half a metre of sea to nothing at a metre and a half.
- **falls as the men tire.** After an hour at the sweeps the party's push falls by a quarter (`SWEEP_FATIGUE`, one
  figure for the party; ESTIMATE). Her speed then falls to about 0.87 of what it was. The source is the
  *Brevdrageren*'s small crew, "nearly exhausted by their labour at the guns and at the sweeps", and the *Wizard*'s
  "fatigued" crew after a night's sweeping. Fresh men at the sweeps, or a spell with them laid in, end it (below).

### How the sweeps turn her

With sweeps out, the helm's order still says where she is to head, and the sweeps do the turning when the rudder
cannot. The men on the side away from the turn pull, and those on the other back their sweeps. That gives a turning
moment about her centre, as large as the rudder's moment would be at 2 knots. It is calibrated so that the Albatross
turns 90 degrees in about three minutes in a flat calm. Once she is heading where the helm wants, both sides pull
again. This is the *Entreprenante* "getting round" by her starboard sweeps.

### Men, and the guns they come from

The captain mans **all the sweeps or half of them** (the user, 2026-12-18). Half means every other sweep on each side,
so she still goes straight. Half the men give half the push, and about 0.7 of the speed, and take half the men from the
guns.

The sweeps are a work party, `"sweeps"`, drawn like the pumps' party:

- **Not at quarters**, the watch rows. Nothing else is thinned.
- **At quarters**, the men come from the hands to spare first, then from the gun crews, aftmost first. A gun crew
  under half its men falls silent. The Albatross's 48 men at the sweeps leave several of her carronades unworked.
  This is the real price: the *Brevdrageren*'s small crew "nearly exhausted by their labour at the guns and at the
  sweeps".
- **"Lay in the sweeps"** releases the party, and the men go back to their guns.

### Tiring, and relieving the men

An hour after the party last came fresh to the sweeps, the push falls by `SWEEP_FATIGUE`, and the first lieutenant asks
whether to rest them or relieve them (below). Either ends the tiring:

- **Relieving** ("relieve the men at the sweeps") sends the party back and draws fresh men in their place. Not at
  quarters, the watch below comes up. At quarters, the fresh men come from the gun crews that are still whole, so other
  guns fall silent, and the tired men go back to the guns they came from. The sweeps keep pulling while the men change
  over.
- **Resting** is laying the sweeps in. After a quarter of an hour's spell the same men are fresh again.
- **Tired men at the guns.** For half an hour after they leave the sweeps, a gun crew that has men back from them loads
  a little slower: a tenth more time to load (ESTIMATE). This is the *Brevdrageren*'s "labour at the guns and at the
  sweeps".

Getting them out takes the class's minutes. She has no push until they are out, and a minute's work goes on each
order to lay them in. A sweep that the ship's own guns need to fire through is not a question here: the sweep ports
lie between the gunports.

### Sweeps shot away

In action the sweeps can be shot away (the *Seagull*, the *Milbrook*). A ball that strikes her side between the
gunports, in a ruling of the umpires or in real damage, can break a sweep with the chance the side's sweeps cover of
it. Each sweep broken takes its men's share of the push. With every sweep gone she can neither move nor turn in a
calm. The first lieutenant tells it: "They've shot away three of the sweeps, sir."

## The orders

Every order goes through the parser (`command-system.md`, "Every order goes through the parser"):

- **The intent:** `{ kind: "sweeps", work: "out" | "half" | "in" | "relieve" }`.
- **The lexicon:** "out sweeps", "get the sweeps out", "man the sweeps", "sweep her" for out; "man half the sweeps",
  "out half the sweeps" for half; "in sweeps", "lay in the sweeps", "unship the sweeps", "secure the sweeps", "rest the
  men at the sweeps" for in; "relieve the men at the sweeps", "fresh hands to the sweeps" for relieve. "Man all the
  sweeps" with half manned brings the rest out.
- **The fixtures:** lines in every tier. The Jev verb and the model's kind are queued in `docs/review/rerecord-queue.md`,
  and the intent is listed in `WAITING_FOR_RERECORD` until the paid re-record.
- **The master answers:**
  - "Aye aye, sir. Out sweeps." Then, when they are out: "Sweeps out and manned, sir." At quarters, the first
    lieutenant names what that costs, as he does for the pumps: "The after guns' crews are at the sweeps, sir: four
    guns can't be worked."
  - Half: "Half the sweeps, aye." At quarters the first lieutenant names the guns, fewer than for all.
  - "In sweeps, aye." Then: "Sweeps laid in, sir."
  - Relieve: "Fresh hands to the sweeps, aye." At quarters the first lieutenant names the guns the fresh men leave.
- **Refusals,** in the master's words:
  - Her class has none: "She has no sweeps, sir."
  - In a breeze where they will not serve (she is making more than 4 knots under sail): "She's going faster than we
    could pull her, sir."
  - In a sea that will not let them row: "We'll not pull her in this sea, sir."
  - Every sweep shot away: "We've no sweeps left, sir."
  - Relieve with no sweeps out: "The sweeps are in, sir."
- **Help:** a `sweeps` topic in `src/cli/help.ts`, and a section in `docs/player/sails.md`, then
  `npx tsx src/cli/help.ts --write`.

## What the officers say, and when

The officers speak up only when the sweeps matter: the wind has died, and the captain has given her an order that means
her to move.

- **The master, becalmed.** Where today he says nothing because the wind is under a knot (`BECALMED`), and she has an
  order to move (a course, to make for or intercept a vessel, to keep station), with less than half a knot of way:
  "She'll not answer her helm in this, sir. Shall I get the sweeps out?" The proposal is the `sweeps` order. He does not
  offer while she is anchored, aground, or lying to on purpose (hove to, or lying by a prize or a boat).
- **The master, a breeze coming.** Sweeps out, and she is making more than 3 knots under sail: "The sails are doing
  the work now, sir. Shall I lay in the sweeps?" The proposal is the order to lay them in.
- **The first lieutenant, at quarters in a calm.** An enemy is within the reach of her long guns and beyond the
  reach of our carronades, and we are not sweeping: "The *Vigilante* has the range of us, sir, and there's no wind to
  close her. Shall we sweep down on her? It will cost the after guns' crews." The proposal is the `sweeps` order. This uses his
  watch on the captain's aims (`src/orders/lieutenant.ts`) and the rule that decides when a matter is raised again.
- **The first lieutenant, the men tiring.** An hour after they came fresh to the sweeps: "The men at the sweeps are
  tiring, sir. Shall I relieve them, or rest them a spell?" The proposal is the order to relieve them; "rest them" lays
  the sweeps in. If the captain lets it pass, he raises it again by the rule that decides when a matter is raised again.
- **The first lieutenant, the sweeps shot away,** as above.

## The French get them too

The coded commanders (`src/orders/commander.ts`, `routines.ts`) and the opposing captain's rules
(`captain-rules.ts`) get the same choice. They read what they would know, as every commander does.

- **The *Vigilante*, a gun-brig with long guns,** in a calm, with the Albatross closing by her sweeps: she sweeps
  away, to hold the range at which her long guns reach and our carronades do not. This is the *Lougen*'s choice.
- **The *Furet*, a lugger,** in a calm: she sweeps onto the Albatross's quarter, where our broadside cannot bear. That
  is the Danish gunboats that "swept up, and, taking a position on each quarter, raked the Seagull at every shot".
- **Escorting:** an escort becalmed away from the convoy she covers sweeps toward it.
- They pay the same price: men at the sweeps are not at the guns.

## What the god view and the deck page show

Each new system lands with its god-view layer and a demo script (CLAUDE.md, "How the work is done"):

- **The god view:** sweeps drawn out from her sides while they are out, shorter on the side that is backing when she
  turns. Her party's men in the inspector, with the guns they have silenced. The same for the French.
- **The captain's view** (`tools/deck`): the sweeps drawn as long oars through her sides, ours and any vessel in sight,
  since a ship under sweeps is plain to see.
- **The demo script** (`test/cli/sweeps-demo.test.ts`): the Albatross becalmed with the *Vigilante* at long range. The
  master offers the sweeps; the captain beats to quarters and orders them out; the first lieutenant names the guns lost;
  she closes into carronade range; a breeze comes; the master offers to lay them in.

## Steps, test-first

Each step lands when green. No step changes a game in which no ship has her sweeps out, so the golden hashes stay as
they are until step 6, when the officers first offer them.

- **S0, the research note:** `docs/references/sweeps.md`. Written with this plan.
- **S1, the push.** `ShipClass.sweeps` for the three classes. A pull while they are out, falling with speed and with
  the sea, set so that each class reaches its calm speed within a quarter knot in a flat calm in ten minutes. Tests:
  each class's calm speed; half the men about 0.7 of it; nothing at 4 knots; nothing in a sea of 1.5 m; golden unchanged.
- **S2, the turning.** With sweeps out and no way, the helm's course turns her by the sweeps. Test: the Albatross turns
  90 degrees in about three minutes, and holds her heading after.
- **S3, the party.** Out, half and in take the class's minutes. The men come from the watch, or at quarters from the
  hands to spare and then the after guns. In sweeps releases them. Tests: the party's men, all and half; the guns
  silenced at quarters, fewer for half; half the sweeps about 0.7 of the speed; no push until they are out.
- **S3b, tiring.** The push falls by `SWEEP_FATIGUE` an hour after the men came fresh; relieving draws fresh men, from
  other guns at quarters; a quarter hour laid in rests them; tired men load a tenth slower for half an hour. Tests for
  each.
- **S4, the orders through the parser.** The intent, the lexicon, the fixtures, the master's answers and refusals; the
  Jev verb and the model's kind queued for the re-record; the help topic and the guide. `test/command/coverage.test.ts`
  holds the first five.
- **S5, sweeps shot away.** In the umpires' rulings and in real damage; the first lieutenant's report; she cannot turn
  in a calm with them all gone.
- **S6, the officers.** The master's offer when becalmed, and to lay them in when a breeze comes; the first lieutenant's
  at quarters when the enemy has the range of us, and when the men tire.
- **S7, the French.** The commanders and the coded captain sweep in a calm by the rules above. A test plays the first
  command in a calm at a few seeds and checks that the *Vigilante* holds her range and the *Furet* takes our quarter.
- **S8, the god view, the deck page and the demo script.** The layers above, and the demo as the acceptance test.

## Decided (the user, 2026-12-18, passed on by the coordinator)

1. **Tiring: yes, simply.** After about an hour at the sweeps the speed falls by a share, and the first lieutenant asks
   to rest or relieve them. Men fresh from the sweeps load a little slower. One fatigue figure for the party, marked
   ESTIMATE, citing the *Brevdrageren*'s crew "nearly exhausted". (Built as above: `SWEEP_FATIGUE`, a quarter of the
   push; a tenth more time to load for half an hour.)
2. **Half the sweeps: yes.** "Man half the sweeps" or all: speed by the square root of the men, about 70% at half, with
   fewer guns silent.
3. **The merchants' sweeps: not now.**
4. **The demo:** the first command made calm, on a test world. No new level.
5. **Boats towing her: later.** It is the next piece after this plan (below).

## As built (2026-12-18, S1 to S4, S6, S8's frame)

Where it lives: `src/orders/sweeps.ts` (the push, the turning, the party, tiring, the orders and their words),
`ShipClass.sweeps` in the three classes, the deck order in `src/command/deck-lexicon.ts` and `src/cli/deck.ts`, the
officers' four findings in `src/orders/findings.ts` and `sweepsChecks` in `src/orders/officers.ts`, the frame's
`ShipFrame.sweeps` in `src/inspect/frame.ts`. Tests: `test/orders/sweeps.test.ts` (the model, 19), and
`test/cli/sweeps.test.ts` (the first command made calm, through the REPL, 7). The golden runs are unchanged: no golden
scenario is becalmed, so the officers never offer them there.

What differs from the plan:

- **The push** is the hull's own resistance at the class's calm speed (`resistanceCoeff × calm²`), times the share of
  the men, the seaway and the tiring, falling from the calm speed to nothing at 4 knots (`SWEEP_STROKE_KN`). So each
  class reaches its calm speed whatever its hull, and the figures in the classes are the period's speeds, not forces.
- **The turning** is a couple of two lateral pulls at the ends of her length, as much as the helm's course is off, full
  at 20 degrees (`TURN_FULL`), with an arm of 0.3 of her length (`TURN_ARM`, ESTIMATE, tuned so the Albatross turns 90
  degrees in two to four minutes). While turning hard the forward push falls by as much.
- **The first lieutenant's offer at quarters** asks whether her broadside at that range outweighs ours (`broadsideAt`),
  not only whether her long guns reach beyond our carronades. The Albatross carries long sixes as well as carronades, so
  "beyond our carronades" alone would not have been the true question; the weight of metal is.
- **The master's becalmed offer** comes after the stalled grace (60 s), not while she is hove to, stopped on purpose,
  lying to for a boat, aground or at anchor. Like the other offers it is not taken by a coded captain's plans: they
  never accept offers, so the fight figures do not move.
- **Relieving** draws the fresh men before releasing the tired ones, so at quarters they come from other guns' crews.
  A crew partly drawn may appear in both parties; the tired loading falls on the men who were at the sweeps.
- **The god view** shows the sweeps in the damage and work panel ("sweeps: pulling, half manned, the men tired, pushing
  4.1 kN"), not yet drawn on the chart: the drawing comes with S8's deck page.
- **The words** are queued for the paid re-record (`docs/review/rerecord-queue.md`): the Jev verb `sweeps` and the
  model's kind `sweeps`; until then the lexicon reads them. S5 and S7 add no words.

### As built, S5, S7 and the demo (2026-12-18, overnight)

- **Sweeps shot away (S5)** in `rule()` (`rulings.ts`), for the umpires' game and real damage alike: a round or chain ball
  striking her side above the water, with her sweeps out, breaks one at `SWEEP_BREAK` (0.12 with every sweep out,
  ESTIMATE: a loom every four feet or so along the waist, half her length), scaled by how many are out. The umpire's dice
  are drawn only while sweeps are out. Grape and canister break none. A broken sweep pulls no more and its men go back;
  the first lieutenant tells how many (`SweepsShotAway`), or "We've no sweeps left, sir.", and "out sweeps" is then
  refused. The god view counts them.
- **The French (S7)** by one rule in the captain's step, after his routine has set the helm (`captainSweeps`): fighting
  and becalmed, sweeps out; the sails drawing (3 knots in a breeze), laid in; tiring, relieved; standing down, laid in.
  No rule of his own for where to go: his routine steers, and the sweeps take her there. So the *Vigilante* sweeping to
  hold her range, the *Furet* onto our quarter and an escort toward her convoy are whatever their plans already do. In
  the demo the *Vigilante*, engaging abeam, held about eight cables while the sloop swept after her.
- **The sweeps turn her to the heading any helm order calls for** (`desiredHeading`): a course, or the wind at an angle,
  which is how a captain's routine steers.
- **No wind, no going about** (found building the demo; not in the plan). With the true wind under a knot
  (`BECALMED`, now in `weather/beaufort.ts`) there is no wind's eye. `closestToWind` (`crew/helmsman.ts`) gives
  close-hauled, or nothing in a calm, and the master's course change, the station keeper, `steerCourse` and the
  captain's steering use it; the pilot steers straight for his point. Before, the *Vigilante* was caught in a tack that
  never filled and circled with her rudder held, and the sloop closing her tacked to and fro at half a knot. A ship in
  a calm is not reported taken aback. Hove to, the men lie on their oars. The golden runs are unchanged by all of it.
- **The demo** (`test/cli/sweeps-demo.test.ts`) puts off the level's own rising breeze (`wind.pending`) to make the calm
  flat, places the sloop a mile and a quarter from the *Vigilante*, and brings the breeze by `scheduleWindChange`. The
  range is reported, not required to fall: the brig sweeps too.
- **`--calm`** (the coordinator passing on the user's wish, so the user can try the sweeps): `npm start first-command --
  --calm` and `play.ts new first-command --calm` play the level in the demo's flat calm all day (`flatCalm`,
  `weather/wind.ts`). Not a level and not in the menu. Kept in the command log's header and the parse journal's start
  record, so a replay, a `play.ts` move and `journal.ts replay` play it calm. At seed 1 the brig is 3½ miles off at the
  start, an hour and more at the sweeps. The opening line still says "light airs"; the merchants "make sail and stand
  towards us" by the convoy's words but cannot move (they have no sweeps: not now, the user's answer).
- **In a calm the words follow** (found playing `--calm`): the status says "becalmed" where the point of sail was, and
  the officer of the watch does not report the wind's direction wandering with nothing behind it (he follows it quietly,
  so a breeze coming back is told by its force).
- **The offers' clocks run from when they were seen** (found in the demo): the master's offer to lay the sweeps in and
  the first lieutenant's to relieve the men waited out their grace from the latest change of sail or course, so with the
  station keeper making and shortening sail in a breeze they never came due. They now run from when each was first
  seen, as flogging canvas does.
- **Not built:** the sweeps drawn in the deck page (`tools/deck`) and on the god view's chart; the god view shows them in
  its panel.

## Moved by the sweeps (T271, 2026-12-28)

The user in the pilot's pool: the sweeps out, "north" ordered, and the master wore her on to the bank under bare poles; nobody could say what the
sweeps were doing; and he wanted them made ready as the cutter is. `src/orders/sweeps-moves.ts`, `src/orders/sweeps.ts`, `src/command/sweeps-words.ts`,
`src/present/sweeps-words.ts`; tests `test/orders/sweeps-moves.test.ts`, `test/orders/sweeps-pool.test.ts`.

- **Rowed and not sailed** (`underSweeps`: sweeps out or going out, no sail set, not at anchor). As an order is compiled, `rowed` puts it into what the
  sweeps do: a course is a turn where she lies, whatever the wind (`issueOrder`, never `orderHelmRound`); a distance is made and she stops there, unless
  another order follows; "tack" and "wear" are a turn on to the other tack; "get her under way" is to give way; "heave to" is to stop. An order
  with sail in it is left alone. `crew.rowed` has the pilot steer straight for a mark. Keeping station and laying aboard are still sail work.
- **Backing water.** ESTIMATES: the push astern is 0.6 of the push ahead (`BACK_SHARE`); the blades held in the water are a drag (`HELD_DRAG`). From the
  sloop's way the master reckons how far she carries (`carries`), and backs so far short of the distance. Turned with way on her, one side backs and the
  other holds water till she is under 0.4 knots, then pulls.
- **Which way round.** The shorter; more than 150 degrees, through the wind's eye, where the wind takes her way off; near ground, the other way if the
  arc she draws has too little water on the first side and more on the other (`turnSide`, `waterTurning`).
- **Measured** in the user's own game, 165 degrees in nine knots of wind with 0.9 knots on her: round in 4.9 minutes, 40 metres of track and never
  more than 37 metres from where she began. The way was off her in two and a half minutes. It could be done from where he ordered it. A hundred yards from
  rest: within ten yards.
- **Made ready** (`readySweeps`): three quarters of the time to get them out (`READY_SHARE`, ESTIMATE). The men told off stay at their stations, so it
  costs nothing at the guns; it may be done under sail at any speed; "secure the sweeps" undoes it.
- **Not done:** sternway ordered ("back her fifty yards"). The French captains' use of theirs is unchanged: all of this is for our own ship.

### Got out for a move of themselves (T273, 2026-12-28)

The user is "very worried that if I ask to move forward 100 yards in a particular direction the master will raise the sails rather than using the
sweeps". With no sail set and the sweeps ready or getting ready (`liesReady`), a move or a turn is made into the sweeps' work as if they were out, and the
first order carries `getOut`: `issueOrder` gets them out before it steers. With them in, no way on her (under half a knot) and shoal water within two cables
(ESTIMATE) he asks (`questionRowing`, kind `row-her`); yes gets them out and gives the order as rowed, no gives it as it was, and no sail is made either way.
"Get her under way" is still an order for sail. A distance of yards or cables on a named course is read with no word of the sweeps (`readMoveTo`).

## Not in this plan

- **Towing by her boats in a calm: the next piece** (the user, 2026-12-18: later). Her boats ahead on a tow line, pulling
  her head round or along, built on the tow (`src/orders/tow.ts`) and the boats' oars (`OARS_KN` in
  `src/orders/boat-officer.ts`).
- Frigates' sweeps. Some frigates had them, but the user's decision names brig-sloops, gun-brigs and luggers.
- The gunboat as a class.
