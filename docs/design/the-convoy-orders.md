# The convoy orders: the first command's second batch

**Status:** the user's direction and go-ahead (2026-12-11), given through the session that is
interviewing him in place of the questions files. It settles questions 11 to 17, 19 and 21 of
`docs/review/overnight-2026-12-11-questions.md`. Built step by step in the `convoy-orders` worktree.

**What:** twelve changes to the first command (`the-first-command.md`), each found by the automated
playtest of 2026-12-11 or asked for by the user: firing with no colours, the second ruse against the
private signal, the bell in the progress reports, boarding a struck merchant from the sloop, the jolly
boat, a gun to leeward, repairs by order, the escorts pressing a beaten sloop, the convoy judging by
what it sees in fog, the escorts retaking prizes, the coded captains using their chase guns, and orders
for the wreck of a fallen mast (the last four added by the user the same day).

**Why:** players tried each of these orders and were refused, or met a rule that read as wrong. The
last makes the level losable: today a captain who steers away and never fires cannot be beaten.

**No paid re-record.** Each new order gets an `Intent`, a lexicon frame and fixture lines, and is
queued in `docs/review/rerecord-queue.md` with its Jev verb and model kind, and listed in
`WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`). One paid run will cover everything after
this batch and the weather-gauge orders (the user, 2026-12-11).

**Not touched:** the master's close work (`src/crew/alongside.ts`, the close, keep station, the speed
keeper), which the first-command worktree is changing.

## The steps

### 1. Firing with no colours

Today, with no colours hoisted, "fire at the Vigilante" fires without a word. The rule of war required
a ship to show her true colours before she fired.

- The first lieutenant asks before firing under no colours, as he does under French ones (`offerOwnColours`,
  `src/orders/officers.ts`): "We're showing no colours, sir. We must show our own before we fire." Yes
  hoists ours and fires; no fires as ordered.
- It applies only with a vessel of another nation in sight (`enemyInSight`), so a sham fight between two
  King's ships asks nothing.
- `stepConvoy` treats a gun fired under no colours as it treats one fired under French colours: the
  career's stain, and the Admiral's answer that supersedes him. The letter says "while no colours were
  flying".
- A gun to leeward or to windward (step 6) fires no shot and is not "firing" in this sense.
- **Shows:** the god view's officers panel shows the question as it shows any; help `colours` and the
  guide's "False colours".

### 2. The second ruse

Today "stall her" then "gain time" three minutes later can make the Vigilante give up sooner, with no
word said: a ruse seen through sets her answer half a minute off, even if the first ruse had bought more.

- A ruse that is seen through keeps the time already bought: her answer stays due when it was.
- The challenge is marked seen through, and any later ruse is answered "She's seen through us, sir: she'll
  not wait on our flags any longer."
- The signal midshipman says so when it happens: "She's seen through it, sir: she's hauled down her
  signal's repeat and is watching us. She'll not wait past the time she gave us." (`RuseSeenThrough`,
  significance 2).
- **Shows:** the god view's challenge label gains "seen through"; help `signals` and the guide's
  "The private signal".

### 3. The bell

Progress reports today say "08:15, eight bells in the morning watch": the bell last struck, which reads
as wrong.

- Progress reports give the time alone ("08:15"). The bell is named only at the half hour, when it is
  struck ("08:30, one bell in the forenoon watch").
- **Shows:** nothing beyond the text; help `time` says so.

### 4. Board a struck merchant from the sloop

"Lay her aboard" works today for the hoy and is answered for our own boat. Players try it on a struck
merchant, to take possession without the cutter.

- "Lay the Marie-Jeanne aboard" of a struck convoy vessel is given to the master as the hoy's order is.
  His alongside work (`src/crew/alongside.ts`) is not changed: its target is already a plain position,
  heading, speed and half-beam. Only the world's lookup of that target learns to read a vessel as well as
  an object (`followQuarry` in `world.ts`, the lay-aboard case in `orders.ts`, `compile.ts`).
- Alongside her, the first lieutenant grapples without being asked (a new module,
  `src/orders/board-prize.ts`, using the grapnels' figures): two lines across, then she is lashed and her
  ship held to ours as a boat on her boat rope is held. A prize crew of the boat's size (five) goes
  across, the struck vessel is taken under our colours (as `PrizeBoarded` takes her today), and the
  lines are cast off.
- The player's own "grapple her", "send a prize crew across" and "cast off" work at each stage. The
  same order under false colours brings the colours question first, as the cutter's does.
- An armed enemy not struck (an escort fighting): refused by the first lieutenant: "Board her, sir? She's
  fighting yet. Strike her colours for her first: the boarders' work is for another day." (Boarding an
  armed enemy belongs to milestone 2.)
- A struck escort may be laid aboard like a merchant.
- **Shows:** the god view draws the lines and the lashed prize as the hoy's; help `boarding` and the
  guide's "Taking prizes".

**As built (2026-12-11).**
- The master's close work is unchanged, but it cannot range up on a struck vessel lying at bare poles:
  her head wanders up to 50° and she has no way, and the brig-sloop overran her and dropped back two
  cables. So the order hails her first (`hailToSteady`): she puts the wind on her quarter (150° off it)
  under her fore lug and mizzen, on the side nearer our heading, about a knot and a half. Under way she
  is his hoy: over two seeds and eight courses and sails he had her fast in 20 to 33 minutes. The
  master's answer says she is hailed. Cast off, her prize crew take in her sail and lie to.
- Her target for the master is `boardingQuarry` (a sea object, or the struck vessel as one), read by
  `followQuarry`, the lay-aboard case in `orders.ts` and `compile.ts`. The order is done when the grapnels
  go across. No chance is drawn: two throws' time, the haul, a minute to board (`GRAPPLE`).
- The colours question comes when the order is given (`then: { how: "lay-aboard" }`), and again, once, if
  French colours are hoisted while she lies lashed. The refusal of an escort is the first lieutenant's
  (`FIRST_LIEUTENANT_REFUSALS`); a merchant not struck is the master's ("Bring her to first").
- Not built: the player's own "grapple her", "send a prize crew across" and "cast off" at each stage (the
  first lieutenant does each unasked), the god view's drawing of the lines, and a help topic of its own
  (the first command's topic and the guide's "Taking prizes" say it).

### 5. The jolly boat

A brig-sloop carried a cutter and a jolly boat. Only the cutter can carry a prize crew today.

- The Albatross and the Apollo have her in use (the Thames has no boat in use). She sails as the cutter's
  class with the cutter's sail handling, as the user directed: drawn at her size, fewer men (a coxswain and
  four oars, one prize crew of three), and a drag that slows her on every point while she points as high.
  A boat of her own waits for the shipyard (the roadmap).
- `BoatSpec` gains her crew and prize crews (`crew`, `prizeCrews`, `prizeCrew`); the cutter's are the
  present figures (ten, two crews of five).
- "Send the jolly boat to the Marie-Jeanne", "hoist out the jolly boat", "recall the jolly boat": the
  boat orders take her by name. A boat order with no boat named means the cutter, as now. The exercises
  of working up use only the cutter.
- The other classes' boats are checked against the research (`first-command-ships.md`, 1.6; the
  Apollo's and Thames' notes), and each class's note says what is in use.
- **Shows:** the god view draws her as it draws the cutter, named; help `boats` and the guide.

### 6. A gun to leeward

"Fire a gun to leeward" was the period's sign of friendship; "to windward", a challenge.

- A new deck order: a gun fired with no shot, on the side named (leeward or windward), by the gunner: at
  once at quarters, in a minute otherwise (ESTIMATE). One round of powder. It is an event of its own
  (`GunToLeeward`/`GunToWindward`), not `ShotsFired`, so it is not "firing" for the colours.
- To windward is heard as any gun: every French vessel within hearing knows the sloop an enemy, as now.
- To leeward under French colours, while the private signal stands, it is a ruse: the fourth, "gun",
  buying 60 s the first time, with the same rule of halves and the same chance of being seen through
  as the others (`the-private-signal.md`, PS3). With no challenge it reassures: no French vessel learns
  anything from it. Under our own colours, or none, it is heard as a gun.
- **Shows:** the god view's smoke for the gun; help `signals` and the guide.

### 7. Repairs by order

"Plug the shot holes", "fother the leak", "repair the rigging", "fish the mainmast": the carpenter and
the boatswain already plug and knot of themselves.

- One deck order, `repair`, with what is to be repaired (holes, the leak, rigging, sails, a mast) or
  nothing named. It is answered by whoever's work it is with what he is doing: the carpenter (holes,
  fothering, masts), the boatswain (rigging), the sailmaker (sails). "I'm plugging them as I find them,
  sir: three plugged, one I can't come at."
- **Fothering:** a sail drawn under her bottom over the holes the carpenter cannot come at, by a party
  of hands (ESTIMATE: twelve men, twenty minutes), after which those holes let in a quarter of the water.
- **Fishing a mast:** a wounded mast section is fished with spars and woldings by the carpenter's crew and
  a party (ESTIMATE: twelve men, forty minutes for a lower mast, half for a topmast). Fished, it has back
  half of the strength it lost.
- **The men** (the user's words: "Only by order, but the carpenter or an officer or sailmaker notices and
  begs for more crew"): the carpenter's, boatswain's and sailmaker's crews work as now. When the work is
  beyond his crew (holes waiting, a mast wounded), each asks through the first lieutenant for hands, as
  the carpenter asks for the pumps. Men go to repairs only by the captain's order, through the work
  parties (`src/orders/parties.ts`).
- **Surplus first:** a ship has hands beyond what her guns and sails need (ESTIMATE: a third of her
  sail trimmers at quarters). They go first, and nobody complains. Past them, men come off the guns
  (the first lieutenant says when a gun is silenced) or off the sail trimmers (the master says her sail
  handling will be slow). Not at quarters the watch does it.
- **Shows:** the god view's damage panel lists the repairs in hand; `damage report` gives each officer's;
  help `damage` and the guide.

**As built (2026-12-11).**
- `src/orders/repairs.ts`: `orderRepair` (the leak fothered, a mast section fished, hands lent the
  boatswain), `stepRepairs`, `repairAnswer` (each line in its speaker's name), `repairWords` (the first
  lieutenant's). One intent, `repair`, with `what` and a mast's `section`; queued for the re-record.
- The hands to spare are a third of the sail trimmers, recorded in a party as `surplus`, which no
  quarter-bill group loses (`surplusLeft`, `drawSurplus` in `parties.ts`). Past them, the after guns'
  crews, or the sail trimmers if named.
- Fothered, a hole the carpenter cannot reach lets in a quarter (`Hole.fothered`, `FOTHERED` in
  `water.ts`). Fished, a section has back half of what it lost, once (`Vessel.repairs.fished`).
- The boatswain: six hands (`RIGGING_MEN`) double his mates' pace, through balance's `rigWorkSeconds`
  factor (`rigFactor`, read in `rulings.ts`); they go back when the rigging is sound.
- The first lieutenant's `hands-wanted`: the carpenter for a hole out of reach or a wounded mast, the
  boatswain with two pieces of rigging or more waiting; real damage only, so the exercises are unchanged.
- Not built: the sailmaker asking for hands (his mending is balance-and-spares'), the god view's list of
  repairs in hand, and the repairs in `damage report` beyond what it said before.

### 8. The escorts press a beaten sloop

Today a captain who steers away and never fires ends the day with a disappointed letter, and nothing
worse can happen.

- An escort that knows the sloop an enemy presses her when she is beaten or slack: ruled beaten by the
  umpires; in real damage, disabled (as `strikesWhy` judges any ship) or with three in five of her men
  down; or her guns silent for five minutes while the escort is within her guns' reach (ESTIMATES). Her
  captain then means to close (`rangeFor`'s close range), whatever his odds.
- **Taken:** the sloop beaten, and an escort not beaten within a cable of her for a minute: the French
  board, and she is taken. The day ends (`ConvoyEnded`, how "taken").
- **The letter:** written from a French prison, then the court martial for the loss of his ship. A
  sloop that fought (the enemy harmed, or our loss heavy) is honourably acquitted, and the career goes on
  with a stain, "lost his ship"; one taken without a fight is dismissed the service, and the career ends.
- Not in the sham fight or anywhere without a convoy: the coded captain's rules for the *Circe* do not
  change.
- **Shows:** the god view labels a pressing escort ("pressing"); the first lieutenant warns once when
  an escort closes on a beaten sloop; the guide's "The end of the day".

**As built (2026-12-11).** `src/orders/press.ts` (`sloopBeaten`, `stepPress`, called from `stepConvoy` before
the end is judged); `Captain.pressing`, read by `rangeFor` and `strategyOn` through `RuleFacts.pressing`; event
`EscortPressing` (first lieutenant); `ConvoyEnded` how "taken" with `by`; `takenReport` and the verdicts
"taken-fought" and "taken-dismissed" in `first-command.ts`, with their stains. The god view's captain's mind
shows "pressing". Slack was narrowed in building: silent and not closing her by a cable, since a sloop closing
with her guns not yet run out was pressed on her approach, and the straight fight at seed 1 was lost.
"Fought" is the enemy harmed by our guns or a fifth of our people down (ESTIMATE).

**Ticket T22, the escorts board a beaten sloop (2026-12-12).** The pre-UAT playtest reached the taken ending in no
game. Two reasons, both in captain.ts `commandShip`:
- A pressing captain's plans and his haul-off reflex (inside 0.75 cable) kept him outside the cable that "taken"
  needs.
- A captain whose enemy was ruled beaten stood down, as in the sham fight.

Mended:
- press.ts picks a boarder (`Captain.boarding`): the escort that knows us, is not beaten and lies nearest the
  beaten sloop. The other keeps to his merchants.
- An eager captain boards at once. A careful one waits `BOARD_CAREFUL_S` (5 min, ESTIMATE) from
  `ConvoyState.beatenSince`.
- captain.ts `boardEnemy` runs before every other part of `commandShip`. Beyond `BOARD_FROM` (3 cables) the
  boarder chases by intercept under all sail; within it she keeps station "close" to `BOARD_CLOSE` (0.4 cable).
- The event `EscortBoarding` is told by the first lieutenant.

Tests: `test/orders/escorts-board.test.ts`, which reaches the taken ending from six cables in the world and
through the REPL.

**Ticket T24, the prizes and the boats (2026-12-12).** The playtest's items 9 and 10 and their smaller kin, each
mended test-first; the list and the questions are in tickets.md, T24. In short:
- Retaking stops at our guns.
- A prize hove to keeps her standing orders, and "close" brings her within a tow.
- Each boat's officer goes with his own boat, and a boat's signal is answered by her alone.
- Prizes are listed as ours, and every boat of ours is known by name.
- The letter tells a prize sent in from one in company.
- A boat pulls under oars to a prize to windward of her.

### 9. The convoy judges by what it sees, in fog too

Added by the user (2026-12-11). The merchants and the escorts still judge the sloop by her true range
for their belief and for their station on the brig, after the fog comes down. T2
(`fog-for-every-ship.md`, `sightOf`) mended this for other ships' commanders, not for the convoy.

- Each French vessel judges the sloop only from her own book of what her people have seen
  (`sightOf`): her colours, her build, her range, whether she closes, whether her guns bear.
- In fog a merchant can lose the sloop and stop fleeing: she goes back to the brig, or lies to, as a
  master who has lost his pursuer would. An escort that loses her searches, as the opposing captain does.
- **Shows:** the god view's `doing` words say "lost sight of the sloop"; the guide's "What the French
  make of you".

- **Searching in fog, by character** (the user, 2026-12-11; evening questions T2, Q1 and Q2). Today a
  captain who loses his enemy in fog holds the search course for ever. An eager captain searches longer
  and wider; a careful one gives up sooner and goes back to his duty (the convoy for an escort, the
  exercise's start in the sham fight). Having given up he heaves to and listens for guns or a bell, or
  keeps station. This holds for the opposing captain and the escorts alike.

**As built (2026-12-11).**
- The convoy's look (`stepConvoy`) reads `sightOf(w, v, us)`. Out of sight, her range to the sloop is
  unknown: no colours read, no build seen through, no joining. A gun is still heard by the true range,
  and escaping is still judged by it.
- A running merchant that has lost the sloop `LOST_S` (5 min) lies to (`ConvoyVessel.lostSloop`). Seen
  again, she flees again. The god view's doing words say "lost sight of the sloop; lying to".
  Changed by T63 (the user's UAT, 2026-12-14): she lies to only when she is in a fog bank herself
  (`IN_FOG`, a ship made out no further than two cables from her). Short of the fog she runs on until she
  reaches it. The words are now "lying to in the fog". "Every man for himself", read within
  `COLOURS_READ` of the brig, sends a merchant lying to, gathering or in company running for the fog.
- Captains (captain.ts `searchFor`):
  - `SEARCH_S` is 45 min eager, 15 careful.
  - The eager captain sweeps at `SWEEP_ANGLE` 60° either side of her last course. The legs are
    `SWEEP_LEG` 5 min, each a quarter longer than the last.
  - Having given up, an escort keeps station 2 cables astern of the gun-brig, or the brig lies to. In
    the sham fight he beats back to `Captain.home` (his first look) and lies to there.
  - He listens: `World.lastGun` within 5 miles, or our bell at each half hour (`BELL_EVERY`) within
    `BELL_HEARD`, a mile. Either sets a fresh search towards it (`search.heard`).
- Golden unchanged. Tests in `test/orders/fog-search.test.ts`.

### 10. Escorts retake prizes

Added by the user (2026-12-11), in place of leaving recapture for later realism. The prize master's
standing order to keep two miles from the enemy (`src/orders/prizes.ts`) then matters.

- An escort that is fighting, not beaten, and nearer a prize of ours than the sloop is, may chase the
  prize and retake her: alongside her (within half a cable, with little way between them) she puts her
  own men aboard, our prize crew become prisoners, and the vessel is French again, lost to us.
- How an escort chooses (decided with step 8): pressing a beaten or slack sloop comes first; otherwise
  she goes for a prize when the prize is much nearer her than the sloop is and the sloop is not within
  her guns' reach. The coded captain's rules for the *Circe* do not change.
- The letter tells it ("the Marie-Jeanne, taken possession of, was retaken by the Vigilante").
  Recapture moves from the roadmap's later realism to the handoff log.
- **Shows:** the god view labels the escort "retaking the Marie-Jeanne"; the lookout reports her
  making for the prize; the guide's "Taking prizes".

**As built (2026-12-11).** `src/orders/retake.ts` (`stepRetake`, called from `stepConvoy` after the press);
`Captain.retaking`/`retakeDone`, and `retakingPrize` in captain.ts, which makes all sail and issues a `chase`
(intercept) to her own ship (`followChase` now runs for every ship); `ConvoyVessel.under`, `retakenBy`;
`flee` exported from convoy.ts. Events `EscortRetaking` (officer of the watch) and `PrizeRetaken` (first
lieutenant). The letter's sentence; `MindFrame.retaking` in the god view. Differs from the plan: "alongside,
little way between them" became "within two cables for two minutes": the prize crew of five yield under her
guns, and a chase between near-equal sailers never brought them alongside. Found: a chasse-marée under a
prize crew outsails the gun-brig and keeps pace with the lugger, so a prize making away is seldom retaken.

### 11. Coded captains use the chase guns

The user's answers (2026-12-11, chasers Q1 and Q7): the gun-brig gets a long gun forward that shifts
to a bow port; the lugger and the chasse-marée get none. Beating the retreat sends the chase guns back
to their broadside ports, taking the minutes a shift takes, in our ship and any coded captain's.

Added by the user (2026-12-11, "yes, with this batch"; `chasers.md`, question 5). The escorts and the
opposing captain shift guns to their chase ports and fire them when chasing or chased: a ship fleeing
fires astern at the chaser's rigging, a chaser fires ahead. Chasers stay forbidden in the exercises, so
the sham fight and working up come out as they do now.

**As built (2026-12-11).** `docs/design/chasers.md`, "As built, the second pass", says what was built and
found; the research is `docs/references/chase-guns.md`, "A sourced pass". In short: the gun-brig's long 6
forward; `ChaseMount.under` for bridle ports (the Thames); arcs by where the gun stood; bow chasers swamped in
a head sea of 2.5 m, bridle ports shut in a sea of 2 m (`chaseHindered`, `ChasersSwamped`); the retreat
sends them back (`returnChasers`); the coded captains shift them in a chase only (`chaseWanted`,
`workChasers`), never in an exercise. Slack (step 8) now also needs the escort to have fired on the sloop
in those five minutes: a sloop manoeuvring was taken for beaten as her guns ran out.

### 12. Orders for the wreck of a fallen mast

Added by the user (2026-12-11; `the-wreck.md`), with the repairs:
- "Save the wreck" (or "get the spars aboard"): in place of cutting it away, the boatswain's party gets the
  spars and sails aboard: an hour or more with the wreck dragging, and the spars and sails are kept.
- "Cut away the wreck" with more hands: the cutting is hastened, the men drawn through the work parties as
  in step 7.
- The default stays: cut away at once, unasked, in action and out of it. Both orders are queued for the
  paid re-record.

**Step 12, as built (2026-12-11).** `orderWreck` in `src/orders/wreck.ts`, intent `wreck` (`how`: save or
cut), queued for the re-record. Saving: an hour for a topmast's wreck, an hour and a half for a lower mast's
or the bowsprit's (`SAVE_S`, ESTIMATES), dragging the while; then its sails go to the sail room as spares
(`ShipState.locker`) and its sections to `Vessel.spars` (for a jury rig to come). Cutting away with more
hands: as many again (twelve), the time left shortened in proportion; it ends a saving. Pounding (12b): in a
sea of two metres or more, a wreck alongside stoves a plank by the waterline every four minutes (`POUND_S`;
a hole of 0.2 m at 0.3 m below, which the carpenter can reach), told by the carpenter. The default, cut away
at once unasked, is unchanged.

### 13. Towing's answers (towing.md, questions 2 to 7)

Added by the user (2026-12-11), on the towing built the same day. See towing.md, "As built, the answers".
- Q2: the parting line is kept as built.
- Q3: who counts as a hulk.
- Q4: the master allows for the tow.
- Q5: towing by signal.
- Q6: the cutter in tow.
- Q7: the first lieutenant offers a tow.

**Step 13, as built (2026-12-11).** All six, test-first; the golden hashes are unchanged.

## Work breakdown

Each step built test-first and landed on its own, with help, guide and handoff entry:

1. Plan (this file).
2. Steps 3, 2 and 1: the bell, the second ruse, firing with no colours.
3. Step 6: the gun to leeward.
4. Step 5: the jolly boat.
5. Step 4: board a struck merchant (after agreeing the lookup with the first-command worktree).
6. Step 7: repairs by order.
7. Step 9: the convoy judges by sight. Step 12 with step 7 (the repairs).
   Step 11 after step 8.
8. Steps 8 and 10: the escorts press a beaten sloop, or retake a prize.
9. The first command's demo and strategies tests gain the new orders where they belong.

## Questions for the user

Each was answered by a period-sound default, built, and left here for review (the user's direction through
define-captain-chart-design, 2026-12-11).

1. **A struck vessel laid aboard is hailed to sail on** (step 4): the master's close work cannot range up on
   one lying at bare poles, so she is told to put the wind on her quarter under her fore lug and mizzen. Is
   that acceptable, or should the master's close work learn to lie alongside a vessel with no way?
2. **Beaten** (step 8) is three in five of her people down, six feet in the well, or unmanageable; **slack**
   is five minutes silent and not closing; **fought** is the enemy harmed or a fifth of ours down. All
   ESTIMATES: are they the right lines?
3. **The straight fight in real damage is usually lost** (found building step 11). Closing the gun-brig
   bow-on and firing as they bear, the sloop is taken in about ten seeds of twelve, with the gun-brig's
   chaser and without it: her broadside rakes us while ours seldom bears. Before step 8 such a fight went on
   until one ship struck, so the loss was not seen. The demo to par, which brings the broadside to bear,
   still wins. Default: left as it is, since it is how the fight is fought that loses it. Should the
   sloop be harder to take, or the master's "close" keep her off our bow?
4. **Chase guns in a heavy sea** (step 11): bow chasers on an open deck are swamped in a head sea of 2.5 m
   from within 60° of the bow; a bridle port is shut in any sea of 2 m. Stern chasers are never hindered.
   ESTIMATES from the research; are they the right lines?
5. **A prize retaken** (step 10): the prize crew yield when an escort has lain within two cables of them
   for two minutes, rather than when she is alongside. The escort does not fire on the prize. Default as
   built; should an escort fire a shot across a fleeing prize's bows?
6. **Searching in fog** (step 9): eager 45 minutes, careful 15; the bell heard within a mile and a gun within
   five. ESTIMATES. The bell is our ship's only (the merchants' are not modelled).
7. **The master's allowance for a tow** (step 13, Q4): the helm held to half its travel while towing (ESTIMATE)
   eases the jerks so much that a hulk's hawser now holds in force 8 and a 6 m sea, and parts only in about
   6.5 m. Is half the right share, or should the allowance be smaller?
8. **"Fire the bow guns"** (ticket T14) is read as the bow chasers. In a ship with broadside guns in her
   foremost ports a player may mean those. Default as built; the queue flags it for review before the
   re-record. The same entry asks whether "tow the X" said in a signal to a prize should be a signal at all.
