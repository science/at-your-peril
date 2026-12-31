# Real damage

**Status:** approved (2026-12-10): the user agreed every proposal in the questions, and directed the
pumps (section 4, "The pumps"). Steps 0 to 4b are built (2026-12-11; "As built" at the end). It
takes up the first command's G1 (real harm) and G3 (water in the hull) (`the-first-command.md`,
section G), and adds what the user asked for: a toggle, and damage that takes time to be known.

## The user's direction (2026-12-10)

> Current damage is from umpires not reality, but this level is reality, so we need a toggle to go
> from umpire damage to real damage. And real damage is not apparently instantly like an umpire
> ruling. We need to model the time it takes to report damage. Damage on the deck, visible from the
> quarter deck should be reported instantly. But guns dismounted, water in the hold, shots below the
> water line, sailors injured or killed all need to take time to report.

## What the game does now

**The umpires' rulings** (`src/orders/rulings.ts`, gunnery.md D8, raking-fire.md) decide what each
ball that strikes a ship does. The umpire draws from a dice stream of his own, so his rulings move
nothing else in the world. For each strike:
- whether the ball goes through, from its speed and the thickness of oak along its path, or lodges,
  or glances off;
- men put out of action by splinters, by quarter-bill group (the gun crews, the sail trimmers, the
  marines, the officers), more if the ball sweeps along her deck;
- guns dismounted along its path;
- a shot below the water: "a leak noted", and counted (`Rulings.leaks`), but nothing more happens;
- the wheel shot away;
- aloft: a sail holed or shot away, a brace or sheet cut, a stay cut, a mast wounded.

**The rulings are enforced.** A gun crew short of men loads slower, a dismounted gun does not fire,
too few sail trimmers work the sails slower, a cut brace leaves its yard where it was, a ship without
her wheel steers by relieving tackles at less than half the rate. The boatswain's mates knot cut
braces and stays, and the wheel is repaired, each in a set time.

**Reported at once, by "the umpire".** Each broadside's rulings are gathered for ten seconds
(`REPORT_S`, the time its balls take to arrive) and read out together, both for harm to us and for
harm we did to her: "I make it three shot in at the Furet's stern, raking her fore and aft, sir. I
rule thirteen of her people out of action."

**Ruled beaten.** A ship is ruled beaten with a third of her company out of action, half a side's
guns dismounted, or her wheel gone with two sets of braces cut. Then she hauls down her colours and
her captain stands down.

**The first command uses all of this on real shot.** The escorts strike when ruled beaten
(`src/orders/convoy.ts`), and the umpire speaks in a level where no umpire is aboard.

**The opposing captain reads the truth.** His alarms and plans weigh his own damage from the rulings
as they stand (`harmOf`, `src/orders/captain.ts`), with no delay.

**What does not exist:** water in the hull, the killed told from the wounded, and any time between
harm done and harm known.

## The model

### 1. The toggle

- **A setting of the world:** `damage: "umpires" | "real"`. Each level sets it. The sham fight and the
  gunnery trials keep the umpires: they are drills, fought with blank charge. The first command is
  real. A command-line flag (`--damage umpires|real`) overrides it, for UAT and for trying a drill
  with real harm.
- **The same dice either way.** What a ball does is decided exactly as now. Real damage changes who
  learns of it, when, and what follows from it; it does not move the umpires' dice. So with the
  setting at "umpires", every level plays exactly as today, and the golden check proves it.
- **What "real" changes:**
  - nobody rules: officers find the harm and report it, each when he would know (section 2);
  - men are killed or wounded, not "out of action" (section 3);
  - shot holes below the water let water in (section 4);
  - nobody is "ruled beaten": a captain strikes when he decides to (section 6);
  - nothing is lifted at the retreat (already true of harm by real shot).

### 2. What is known, and when

This is the heart of the plan. Each harm becomes a **finding**: what happened, when it happened, and
when the captain is told and by whom. A ship keeps two records: the truth (the rulings, as now, read
by the simulation) and what her captain has been told (read by the reports, by `status`, and by any
captain's decisions). The simulation always runs on the truth: a dismounted gun stops firing at once,
whether or not anyone has said so.

**Seen from the quarterdeck: told at once** (within a few seconds, as the umpire is now):
- sails holed or shot away, a yard or mast shot away and falling;
- a brace or sheet cut: the yard swings, or the sail flaps;
- the wheel shot away (the helmsman stands beside the captain);
- men struck on the quarterdeck;
- guns on the quarterdeck and forecastle, and, on a flush-decked vessel, every gun on her deck. The
  *Pelican* is flush-decked: all her guns stand on the open upper deck in the captain's sight. The
  frigates' main-deck guns under the gangways and the forecastle are out of his sight.
- Which places on deck are in sight is worked out from each class's deck plan (the quarterdeck, the
  forecastle, the gangways and the waist), not from the kind of harm.

**Brought aft by a messenger: a minute or two** (ESTIMATE, research to confirm):
- a gun dismounted out of sight from the quarterdeck: the lieutenant of that deck sends a midshipman;
- a gun crew's losses, at the same time: "Number four gun has lost three men, sir; I've made it up
  from number five."

**Found by the carpenter: minutes** (ESTIMATE):
- **Shot below the water.** The carpenter and his mates go round the wings, the passage along her side
  below the waterline, with shot plugs. A hole is found some minutes after it is made, and plugged
  some minutes after that. He reports each: "Two shot holes below the water forward, sir, both
  plugged."
- **Water in the hold.** Known only by sounding the well: an iron rod let down the pump well. The
  carpenter sounds it at set times in action, and when ordered. The first figure comes at the first
  sounding: "Two feet of water in the well, sir, and gaining." (Section 4 gives the water itself.)
- **A mast wounded** below where the eye can judge it: found when the carpenter or the boatswain looks
  it over. A mast shot through and falling is seen at once.

**The killed and the wounded: rough during the action, counted after it** (ESTIMATE):
- The wounded are carried below to the surgeon; the dead are put over the side or laid out of the way.
  In action nobody counts.
- During the action the first lieutenant knows roughly, from what he sees and hears: "A good many men
  down at the forward guns, sir." He says so when asked, or when it is heavy.
- The surgeon's count comes when the action is over, or when the captain sends to ask: "Four killed,
  sir, and eleven wounded, two of them badly." The killed are known for certain only when the people
  are mustered.

**New orders, through the parser** (each in the re-record queue): "sound the well", "what is the
carpenter's report?", "how many men have we lost?" (asks the first lieutenant in action, the surgeon
after). They need an intent, a lexicon frame, fixture lines, a Jev verb and the model's kind, as every
order does.

**`status`** shows what the captain has been told, with how long ago: "Damage reported: two guns
dismounted; two shot holes below the water, plugged; two feet in the well at 10:14."

### 3. The killed and the wounded

- Each man put out of action is drawn killed or wounded, by the shot that struck him (a round shot
  kills more than a splinter): the share killed an ESTIMATE until the research gives one.
- The simulation counts both alike, as men lost to their quarters, as now.
- The career keeps the totals for the letter to the Admiral, which lists them as the Gazette did.

### 4. Water in the hull (the first command's G3)

The largest piece of engine work in the plan, so it is a step of its own.
- **The holes.** A ball through her below or near the waterline makes a hole of about its own
  diameter, at a height on her side. Its depth under the water changes as she heels and rolls: heeled
  to that side it lies deeper and lets in more, heeled away it may come out of the water.
- **The inflow** through each hole by its depth under the water (water through an orifice, the flow
  growing with the square root of the depth).
- **Plugging.** The carpenter plugs each hole he has found (section 2), stopping most of its flow.
- **The pumps** (the user's direction, 2026-12-10):
  - Each class has one or more pumps (research: chain pumps in a frigate, perhaps fewer and smaller in
    a sloop). Each pump needs a least number of men to work at all; more men, up to a limit, make it
    pump more, by a rate in tons an hour per pump from the research.
  - The quarter bill gains a **pumping station**: the men at it, by pump. Men are taken to it from
    other stations (the guns first by their numbers, or the sail trimmers, or the boarders) by a new
    way of moving men between stations, which the crew by role (S6) will later grow.
  - **The men stay at the guns until the captain orders otherwise.** The carpenter does not take them.
  - **The carpenter presses for men.** While the water in the well is rising in any meaningful way
    (ESTIMATE: gaining by more than a few inches between soundings), he asks the first lieutenant for
    men for the pumps, and the first lieutenant puts it to the captain, again at each sounding while it
    keeps rising: "The carpenter's asking for men at the pumps again, sir: three feet in the well and
    gaining. Shall I send him the after guns' crews?" Yes moves the men; the captain may also order it
    in his own words ("man the pumps", "put ten men on the pumps", "send the waisters to the pumps").
    The orders go through the parser, and to the re-record queue.
- **Its weight.** Water in her hold makes her heavier and lower: slower, and slower to answer her helm,
  through her displacement in the hull model.
- **Disabled.** Too much water, or too cut up aloft, to be sailed or fought, a vessel is disabled: the
  user's answer that "disabled counts as beaten, and nothing need sink". The first lieutenant says so
  of an enemy, and that further firing is needless. Nothing sinks in this plan.

### 5. Her damage, as seen from our deck

- **With the umpires,** we hear her umpire's rulings, as now.
- **With real damage,** we know only what our officers can see of her, by the captain's view's rule
  of sight (`clarity()`): sails holed and shot away, a mast or yard down, her fire slackening (the
  officers at the guns already count her guns firing), her heel or her trim changing as she takes in
  water, her colours coming down. Never her casualties, until she has struck and a prize crew is
  aboard.
- **The god view** keeps the truth, and shows beside it what each captain has been told.

### 6. Striking by decision (the first command's G1)

- With no umpire, nobody is ruled beaten. Each French captain decides to strike from what he has been
  told of his own damage (the delays of section 2 apply to him too), from what he can see of ours,
  from the odds and from his character. The umpires' thresholds (a third of his men, half a side's
  guns, unmanageable) are the starting points of his rule, moved by his character.
- A disabled vessel strikes, or is beaten whether she strikes or not.
- The merchants already decide for themselves (the merchant masters).
- Our ship never strikes by rule: that is the player's, and hauling down our colours is not an order
  the game reads.

### 7. Who speaks

The umpire's lines go to the officers who would know:
- the master: the sails, the masts and yards, the steering;
- the boatswain: rigging cut, and knotted again;
- the carpenter: shot holes, plugging, the well, a mast wounded;
- the first lieutenant, or the lieutenant of the deck: guns dismounted, gun crews short, a rough count
  of men down;
- the surgeon: the killed and wounded.

The *Pelican*'s boatswain and surgeon have names in the career (`PELICAN_PEOPLE`,
`src/exercise/career.ts`); she needs a carpenter.

## Work breakdown

Each step is built test-first and lands on its own. With the toggle at "umpires" each must leave the
golden check unchanged.

0. **Research (no code)**, to `docs/references/damage-reports.md`:
   - how damage became known in action: messengers from the gun decks, the carpenter's walk and shot
     plugs, how often the well was sounded and how it was reported, the surgeon's count, when the
     killed and wounded were known;
   - the pumps' rate in a sloop and a frigate, and the men they took;
   - the share of men struck who were killed, by round shot and by splinters;
   - what the captain could see from the quarterdeck of a frigate and of a flush-decked brig-sloop.
   Where no source gives a figure, it is marked ESTIMATE.
1. **The toggle and the findings.** `World.damage`, set by each level and by the flag. The findings
   kept beside the rulings, each with when it is told and by whom; in real mode, what is seen from the
   quarterdeck reported at once by the officer whose matter it is, and nothing by an umpire.
2. **The delayed reports:** guns and gun crews by messenger, holes and masts by the carpenter's rounds,
   `status` showing what has been told.
3. **The killed and the wounded:** the split, the first lieutenant's rough count, the surgeon's count,
   the orders to ask, and the letter's list.
4. **Water in the hull:** holes, inflow by heel, plugging, the well and "sound the well", the weight's
   effect on speed and helm, and disabled.
4b. **The pumps:** each class's pumps with their least and most crews and rates; the pumping station in
   the quarter bill and moving men to it from other stations; the carpenter pressing for men; the
   orders to man the pumps.
5. **Her damage seen from our deck:** our officers' observations of the enemy in real mode, by sight.
6. **Striking by decision:** the French captains strike from what they have been told; "further firing
   is needless" for a disabled enemy.
7. **The first command in real mode:** the demo script to par again, the help and the player guide,
   the god view's truth and told side by side.

## Not in this plan

- sinking (the user: nothing need sink in this level), fire aboard, a magazine blowing up;
- the surgeon's skill, and wounded men dying later;
- repairs at sea beyond those built (knotting, plugging), such as fishing a wounded mast;
- the enemy's casualties beyond the total the prize crew finds;
- the crew by role (S6), beyond taking the pump crews from the guns.

## Questions for the user

1. **Where the toggle lives.** Proposed: each level sets it (the sham fight and trials umpires, the
   first command real), and a command-line flag overrides it for any level. Is a typed command in the
   game wanted as well, to switch in the middle of a level?
2. **Seen from the quarterdeck.** Proposed: decided by where on the deck the harm is, from each class's
   deck plan. On the *Pelican* every gun is in sight, so a dismounted gun there is reported at once; on
   a frigate a main-deck gun under the gangways is reported by messenger. Is that the rule you want, or
   should a dismounted gun always take time, as your message lists it?
3. **Casualties during the action.** Proposed: a rough word from the first lieutenant when it is heavy
   or when asked, and the surgeon's count after the action or when sent for. Or nothing at all until
   the surgeon's count?
4. **The well.** Proposed: the carpenter sounds it of his own accord every ten minutes in action
   (ESTIMATE until the research), and whenever ordered. Is that the right rhythm to play with?
5. **The enemy's harm.** Proposed: only what can be seen from our deck; no casualty figures until she
   has struck and been boarded. The god view keeps the truth. Agreed?
6. **The French captains' own knowledge.** Proposed: they too learn their damage with the same delays,
   and strike by decision from what they have been told. Agreed?
7. **The pumps.** Proposed: men at the pumps come from the guns, so a leaking ship fights fewer guns.
   Wanted now, or later with the crew by role (S6)?

## The user's answers (2026-12-10)

All seven proposals are agreed. On the pumps (7): now, but the men stay at the guns until the captain
orders otherwise, the carpenter pressing the first lieutenant for men again and again while the water
rises; each pump has a least crew and a most, more men pumping more; a pumping station in the quarter
bill and a way to take men off other work (section 4, "The pumps").

## As built

### Steps 0 and 1 (2026-12-11)

- **Step 0:** the research note is `docs/references/damage-reports.md`. Its figures: a messenger from a
  frigate's gun deck 30 to 90 s; a reachable hole found and plugged in 2 to 5 minutes; the well sounded
  every 10 to 15 minutes in action, reported in feet and inches; a chain pump 83 tons an hour with four
  men and 65 with two (the *Seaford* trial, Falconer 1780); a brig-sloop two chain pumps, a frigate two
  and two hand pumps (ESTIMATE); of men struck, 25 to 30 per cent killed (Blane's 1 to 3; the fleet
  returns' 26 per cent); the exact count only at the muster after the action.
- **Step 1, the toggle:** `World.damage` ("umpires", the default, or "real"); the first command sets
  "real"; `--damage umpires|real` overrides any level. With the umpires every level plays as before
  (golden: sham fight, boat, hoy unchanged).
- **Step 1, the findings** (`src/orders/damage.ts`): in real mode `stepRulings` notes each ruling as
  findings (`findingsOf`) and tells them when due (`tellFindings`, event `DamageReported`, its speaker the
  officer): at once (`SEEN_S`, 5 s) the master's sails, masts shot away and the wheel, the boatswain's
  braces, sheets and stays, the first lieutenant's guns in sight (`gunInSight`: every gun of a
  flush-decked vessel; a frigate's upper-deck guns only in the open waist); by messenger (`MESSENGER_S`,
  60 s) the lieutenant of the main deck's guns out of sight; at the carpenter's rounds (`CARPENTER_S`,
  180 s) shot holes below the water and masts wounded. Each officer's findings due within 5 s of his
  first are one line. The firing ship is told nothing. `castles()` moved from rulings.ts to damage.ts.
- **Beaten, for now:** an escort is still beaten by the umpires' thresholds until step 6, told as
  "Vigilante has struck her colours, sir! Cease firing!"; our own ship is never ruled beaten in real mode.
- **Not yet:** men put out of action are not told at all until step 3 (the first lieutenant's word, the
  surgeon's count). The well and "sound the well" are step 4.

### Step 3, the killed and the wounded (2026-12-11)

- Each man struck is killed (`KILLED_SHARE`, 0.27) or wounded, drawn by the ship's own dice
  (`world.casualtyDice`, keyed `<id>:casualties`), so the umpires' dice move nothing. Kept on her
  rulings: `killed`, `wounded`, `counted`, and `harmed` (when harm last came).
- The first lieutenant's rough word (`roughWords`), as a finding told at once: three or more men down in
  a broadside, "several", eight or more, "a good many". A man or two goes below unremarked.
- The surgeon's count when the action is over (no harm for `QUIET_S`, 300 s; ESTIMATE): told once, and
  again only after more men are struck.
- "How many men have we lost?" (intent `ask` about `losses`, `lossesAnswer`): in action the first
  lieutenant's rough word, after it the surgeon's count. Jev's verb and the model's kind are queued.
- The letter to the Admiral gives the loss ("Our loss is two killed and five wounded", or "no loss in
  men"). The career keeps no figure of its own yet.
- Not done: wounded men dying later, the surgeon's skill, the enemy's loss as found by a prize crew.

### Step 2, finished (2026-12-11)

The delayed reports came with step 1. `status` now lists what has been told (`damageStatus`,
`src/present/text.ts`, from `Rulings.told`): guns dismounted, sails shot away, canvas holed, braces and
stays cut, masts, the wheel, shot holes (plugged), and the men (not yet counted, or the surgeon's count),
with how long since the last report.

### Step 4, water in the hull (2026-12-11)

- `src/orders/water.ts`. A ball through her below the waterline or within `NEAR_WATER` (0.5 m) above it
  records a hole on its ruling (`Ruling.hole`: height, side, diameter; data only, so the umpires' game is
  unchanged). In real mode each becomes a `Hole` on her rulings.
- Inflow by the orifice formula, halved for the fibres (`inflowTph`): an 18-pounder hole a foot under, 35
  tons an hour. Its depth with heel (`holeDepth`): heeled toward it, deeper by half her beam times the sine
  of the heel.
- The carpenter finds a hole at `CARPENTER_S` (moved here from damage.ts) and plugs it `PLUG_S` (120 s)
  later, unless it is one of the quarter he cannot come at (his own dice); plugged, a tenth flows.
- `ShipState.water` (kg) is read by the sailing step: her mass, and her resistance by her displacement's
  two-thirds power. Absent, the step is as before (golden unchanged).
- The well (`wellFeet`, `tonsPerFoot`: half her waterplane a foot deep, 28 tons in the *Pelican*): sounded
  every `SOUND_S` (600 s) from the first hole, the carpenter's report gaining, holding or falling; "sound the
  well" (`ask` about `well`, `wellAnswer`) at any time; `status` gives the last sounding.
- Disabled at `DISABLED_FEET` (6 feet): `beatenWhy` "water", so an enemy strikes; our ship is never beaten.
- The first lieutenant does not yet say further firing is needless; the enemy strikes, and the guns cease
  as for any vessel struck.

### Step 4b, the pumps (2026-12-11)

- `src/orders/water.ts`. `pumpsOf(cls)` by her complement (ESTIMATE): 150 or more, two chain and two hand
  pumps; 40 or more, two chain pumps; less, one hand pump. A chain pump needs 2 men, gives the *Seaford*
  trial's rate with 4 (83 tons an hour) and takes at most 8 (100, ESTIMATE); a hand pump 1 to 2 men, 10 to 15
  tons. All sustained at 0.65 of the trial rate (the men relieved). `share` mans each pump to its least in
  turn, then adds men one by one.
- The pumping station is `Rulings.pumps.from`: the men taken, by the quarter bill's group. `manPumps` takes
  them from the gun crews aftmost first (gun numbers rise from the bow), or the sail trimmers; not at
  quarters, from "watch", which thins nothing. `enforce()` (rulings.ts) subtracts them from the groups as it
  does men out of action: a gun crew under half cannot work its gun (`crewPace`), fewer trimmers slow the
  sail work (`crew.hands`). `stopPumps` sends them back.
- `stepWater` subtracts the pumps' rate from the inflow, down to a dry well.
- The carpenter presses: each sounding records its gain and how many soundings in a row have gained more
  than `GAINING` (3 inches). The first lieutenant's finding `pumps-wanted` (lieutenant.ts, `pumpsChecks`)
  is raised at such a sounding while the pumps are not fully manned; each sounding is its own matter, so he
  asks again ("again") at the next. Its proposal is the order spec `pumps` (from the guns); yes answers with
  the men sent and any guns left without a crew.
- The order on deck `pumps` (`men`, `from`, `stop`), read by the lexicon ("man the pumps", "put ten men on
  the pumps", "send the waisters to the pumps", "secure the pumps"); Jev's verb and the model's kind wait in
  the re-record queue (`WAITING_FOR_RERECORD`).
- Not yet: the enemy's pumps (step 6, with her captain's decisions); the men tiring; a pump wounded by shot.

### Step 5, her damage seen from our deck (2026-12-11)

- `src/orders/seen.ts`, `lookAtHer(world, her)`, called in `stepRulings`'s real branch for every vessel with
  rulings that is not ours and not a boat. Every `LOOK_S` (5 s) our officers look at her, if she is within
  `DETAIL_RANGE` (2 miles, ESTIMATE) and our deck sees her at all (`clarity` from the deck above 0).
- What they look at is her state, not the moment of each hit: the rulings logged on her since they last made
  her out (a sail or a mast `away`), her guns dismounted past a third and two thirds of her armament, and her
  well past `LOW_FEET` (3½ feet, half way to disabled). What they remark is kept on her rulings
  (`Rulings.seenFromUs`), so each thing is told once, and harm done out of sight is told when she is made out.
- Told as `SeenOfHer` events to our ship: the master for sails, masts and water, the first lieutenant for her
  fire. With the umpires nothing changes (golden: the first command's printed lines are unchanged).
- Not built: her heel or trim changing short of lying low; her colours coming down is the strike's own report.
  The god view's "told beside truth" is step 7.

### Step 6, striking by decision (2026-12-11)

- `src/orders/strike.ts`, `strikesWhy(world, v)`, takes the place of the umpires' `beatenWhy` in real mode for
  every vessel but ours (`stepRulings`); our ship is still never beaten by rule.
- **What he knows:** the findings told aboard her (`Rulings.told`, with damage.ts's delays): the men down by
  the first lieutenant's words, the guns dismounted. Not the truth in `Rulings.out`.
- **His resolve** (`resolveOf`): `RESOLVE` by temperament (eager 1.25, careful 0.9, ESTIMATES) times `ALONE`
  (0.85) when a consort of his nation has struck. It multiplies the umpires' thresholds (`BEATEN_MEN`,
  `BEATEN_GUNS`), capped at three in five of his men and every gun of a side.
- **Disabled** (the truth, which nobody aboard can miss): water past `DISABLED_FEET`, or no wheel and two masts'
  braces cut. She strikes whatever her resolve.
- Told by the same `RuledBeaten` event and words ("has struck her colours, sir! Cease firing!").
- Not built: what he sees of our harm, and the odds, moving his resolve; "further firing is needless" (a
  disabled vessel strikes at once, so there is nothing to say it of). The merchants decide as before.

### The damage report (the user, 2026-12-11)

- "Damage report" gives all the harm to the ship and the repairs in hand, a line from each officer
  (`damageReport`, `src/present/text.ts`; the guide's "The damage report"). Each officer reports what he has
  found, whether told yet or kept for his next report, and the state of his own work (knotting, plugging, the
  pumps, bending, the sailmaker, the master's balance). Fishing a wounded mast is said to be wanted, and is not
  yet a job anyone does. Jev's verb and the model's kind wait for the re-record.

### Step 7, the first command in real mode (2026-12-11)

- **The demo to par:** `test/cli/first-command-real.test.ts` plays the demo script's orders at seed 1 in real
  damage. The ruse takes the Marie-Jeanne; the Vigilante strikes at 10:32 and the Furet at 10:49, each by
  "men" from what his first lieutenant told him; par is met; our loss (9 killed and 20 wounded on the run that
  set it) is told by the surgeon and in the letter. The umpires' demo (`first-command-demo.test.ts`) is
  unchanged but for the letter.
- **The letter** named a beaten escort twice: once as struck to the sloop and again as "struck, but could not
  be boarded". It is now named once: "After an action, Vigilante and Furet struck to the sloop, but the fog came
  down before I could take possession of them" (`firstCommandReport`).
- **The god view:** `DamageFrame.told` (real damage only) gives what her captain has been told beside the
  truth: men down and guns dismounted as reported (`toldOf`), findings not yet told, and the men told that
  make him strike (`strikeAtMen`, null for ours). The damage panel shows it under the truth.
- **Help and guide:** the first command's guide already describes real damage; its stand-ins line now
  names what is not built (the French pumps, their resolve moved by what they see). The god view's guide
  describes the panel.

### A man is in one place (T297, 2026-12-31)

**The fault.** At quarters the first lieutenant makes up a gun crew too few to work its gun, from crews that cannot work theirs, the
idlers and the hands to spare. The umpire's sum (`putOut` in `rulings.ts`) counted men by the quarter bill, not by where they stood. So:

- *Men back for every ball of one step.* A crew made up of ten had ten to lose to each ball that arrived in the same half second, not ten in all.
- *Struck where they came from too.* The hands to spare are sail trimmers. Struck at the guns, they could be struck again as sail trimmers; so could men away at the pumps, in a boat or in a prize.
- *The dead sent back.* When more had been struck at the guns than there were hands to lend, the rest were forgotten, and stood at the guns again. A ship fired into for thirty seconds without end lost 1,092 men of 264.
- *Men drowned from a swamped boat* were counted killed and went back to their stations with her.

**The rule now** (`parties.ts`: `menAt`, `atHome`, `strikeMan`). A shot strikes those who stand at a station at that moment: its own men, less those gone to
a party or another gun, and those lent to it (`GunsState.lent`). Whoever is struck is counted out where he belongs, and is gone at once from the party or the crew that lent him.
A crew's own men are struck first, then those lent to it. In `Rulings.out` the hands to spare and the idlers have names of their own, `surplus` and `idlers`, as they have in a party.
There is no cap on any total. Whoever puts men out of action must do it by `strikeMan` and count them with `menAt`, and not by `g.men - out`.

**What holds it:** `test/orders/one-place.test.ts` (every kind of party, round shot and grape, until few are left) and `test/cli/one-place-fights.test.ts` (whole fights): at every step, for every ship, the
killed, the wounded and the fit are the company she began with.

**What it moved** (`npx tsx scripts/struck.ts`, real damage, the same seeds before and after; the change with its standard error):

- *The first command by the demo's orders, 60 seeds.* A man was struck twice in 27 of the 60, 146 men in all, two or three a fight; once a ship lost more than her company. The sloop won 50 and now 53: three lost days became won, and none the other way, which chance does one time in four.
  Our loss 1.3 fewer (1.4), the lugger's 0.7 fewer (0.4), the brig's 0.8 more (0.8), the fight 0.9 minutes shorter (1.2). In 42 of the 60 nothing changed at all. **If it is easier, it is by less than can be told from chance.**
- *The first command by the coded captain, 20 seeds.* Struck twice in 8, 57 men; in two the brig lost 90 and 82 men of 80. Won 6 and now 4, lost 2 and 2, the rest not ended in six hours, for the lugger gets away. The brig's loss 2.0 fewer (0.8), the lugger's 1.6 fewer (0.8), ours 0.6 more (0.7).
- *The sham fight with real shot, 20 seeds.* Struck twice in 8, 49 men. Won 19 and 19; losses and length unchanged within their error.
- *Coded matches with the umpires, 20 seeds:* the Circe beaten in 20 and 20; three of the twenty fights went a little otherwise.
- *The fight measures* (`./scripts/test.sh escorts demo straight hunt --escorts coordinated`, 20 seeds each): with the umpires all 60 fights are the same to the man. With real damage 9 of the 60 differ. Hunting the
  lugger first won 19 and 19 (one lost day won, one won day lost); going straight at the brig won 5 and 4, the fifth not ended in its time; the demo's captain there won none and none. Our own loss is the same within a tenth of a man in all three.
- *The prototype hand to hand* (`npx tsx scripts/hand-to-hand.ts`, 20 seeds a plan, won being struck or carried): the guns alone won 14 and now 11, aboard at once 13 and 11, aboard when a quarter are down 15 and 15;
  ours down 57 and 58, 65 and 64, 50 and 54. All within chance at twenty. Its losses on deck (`lose`, `boarding-guns.ts`) are now taken from where the men stood, and it no longer needs its total held to her company.

**Found, and not mended here:**

- *Men of the watch do two things at once* (mended since, T299). A boat manned, or the pumps, before she beats to quarters take men "of the watch", who are nobody in the quarter bill. When she then goes to quarters they are at their guns as well (the sweeps alone draw their men again). Nobody is struck twice by it, but the work is done for nothing.
- *A boat of ours fired into* (mended since, T300) keeps her own count of men struck. They are not in the ship's count, and come back whole. It did not happen in any fight measured.
- *Her captain is told only of three or more men down at one moment* (mended since, T301; `ROUGH_MEN`). So the Vigilante at seed 5 lost all of her eighty to the coded captain, and struck for her guns, not for her men.

### A man does one job (T299 to T301, 2026-12-31)

**At quarters the watch's men are missed from their guns (T299).** Before the drum beats, the watch pumps, mans the boats and works aloft, and nobody is the shorter for it.
Once she is at quarters each of those men has a station. `eachOneJob` (`src/orders/one-job.ts`) then draws them as they would have been drawn at quarters: the hands to spare, the sail trimmers she
can spare, then the after guns. It covers the pumps, every party at work, a boat away with nobody told off for her, and a prize crew. If the guns are the shorter for it the first lieutenant says so,
once. *Left (T302):* a party landed for a raid is still not missed from the ship. It is up to forty men, and it bears on the raid's balance.

**Struck in a boat of ours, struck out of the ship (T300).** A boat's killed and wounded were kept in the boat and forgotten. `boatsLosses` adds them to the ship's count, and so to the surgeon's and the
letter's, when they are known aboard: she is near (two cables) and in sight, or is alongside again, or is seen lost. The first lieutenant tells it.

**Another ship's captain knows his own losses (T301).** He was told only of three men or more down at one moment. A crew worn down by ones and twos never reached him: the Vigilante had all eighty of her people
down and struck for her guns. Now every man down is known to him within two minutes (`TALLY_S`, ESTIMATE), singly or not; three or more at once within five seconds, as before. **No threshold of his was changed.**
Our own captain is told in words, as before.

**What they moved** (`scripts/struck.ts`). T299 and T300 moved no fight measured: every one of them is the same to the man with them as without. T301 does all of it, alone; with all three, the fights are those of T301 alone.
The same seeds before and after (the change with its standard error):

- **The first command by the demo's orders, 60 seeds, is a little easier, and by more than chance.** Won 53 and now 55, lost 7 and now 5. The brig strikes 3.1 minutes sooner (1.2), an hour into the fight; the lugger 1.1 sooner (0.4), at half an hour.
  Our loss is 2.5 men fewer (1.2) of 38, the lugger's 1.8 fewer (0.6), the brig's 1.8 fewer (0.7). The lugger strikes for her men in 59 where it was 55, and for her guns in 1 where it was 5; the brig for her men in 52, where it was 50. 33 of the 60 fights did not change.
- **By the coded captain, 40 seeds,** who fights at longer range where men fall singly, it moves much more. Won 8 and now 10, lost 4 and now none; the lugger gets away in the other 30. The brig struck in 36, for her men in 30, at 52 minutes; now in all 40, always for her men, at 37.
  She loses 21 fewer men of 80 (1.9), and we 12 fewer (2.0).
- *Lost days, both together:* six turned to something better and none the other way, which chance does one time in thirty.
- **The sham fight with real shot, 20 seeds:** won 19 and 19, in 5.5 minutes less (2.2); the Circe loses 21 fewer (4.8), the Apollo 7 fewer (2.2).
- **Coded matches and the escorts with the umpires:** unchanged to the man. With real damage, 23 of the escorts' 60 fights differ: demo won 0 and 1, straight 4 and 4 (three won, three no longer), hunting 19 and 19; our loss about a man less.
- **Hand to hand, 20 seeds a plan:** the guns alone took her in 11 and now 16, ours down 58 and 47, 83 minutes and 57; boarding at once is unchanged; boarding when a quarter are down 15 and 17, ours down 54 and 47.
- **The golden check:** none of the 43 scenarios changed.

**Why it is the truer rule.** What made him strike used to depend on how the shot happened to fall. Eight men down in one broadside counted; eight down one after another did not, and a captain could stand among eighty dead and wounded and have heard of none of them.
In a vessel of eighty men, with her guns on the open deck, that is not possible. The wounded go below past him, and the crews send for hands. Nothing about his courage was changed: he strikes at the share he always struck at, of losses he now knows of.

**Against the record.** What share of their people French ships had lost when they struck, from our own notes: the *Unité* 8 in the hundred, the *Sensible* 18 to 27, the *Courier-National* 23, the *Hirondelle* 26, the *Sans-Souci* 49, the *Dame Ernouf* 58,
the *Atalante* 75 (`morale-in-action.md`, `boarding-cases.md`). The middle one is 26. These are losses for the whole action, some of it after boarders had come and gone, and seven ships are few. In the game, for those that struck:

- *The lugger:* by the demo's orders 45 in the hundred, now 42.
- *The brig:* by the demo's orders 53, now 49; by the coded captain 74, now 47, and never above 61 where she had reached 100.
- *The Circe:* 49, now 42.

These are the middle of each, and are within the record's range but still well above its middle. What is left is his resolve (a third of his men, times 1.25 for an eager captain, 0.9 for a careful one) and what falls in the two minutes before he
knows. It was not touched: to bring them down to the record is a choice for the user, for it would make the first command easier again.
