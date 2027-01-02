# Batteries: guns ashore, heated shot, and the raid on Erquy

Phase 3 of mission 2 (`a-particular-service.md`, "Is it too big", phase 3; "What the game needs", 8; act 2's
"Destroying a battery"), ticket T85. This plan is in the milestone format. It was written on the night of
2026-12-16 on the user's direction to take the recommended answers: every choice the user has not made is taken
as recommended, listed under "Decided here", and sent to the main session for the interview. The research
behind it is `docs/references/particular-service.md`, sections 2 ("Coastal batteries: their guns, men and
furnaces") and 4 ("Ships against batteries, and raids on batteries"), and figures marked ESTIMATE below.

The user decided (`a-particular-service.md`, "Decided"): shore action as scenes of beats now, a map of the
shore later (3); par is one battery or post destroyed (10).

## Target

Guns ashore that a ship must respect, and the way the period took them:
- a battery on the real bay, with its guns, its arc over the sea, its height, its earthwork and its garrison,
  firing the shot already built;
- its commander, coded: when it is alarmed, when it opens fire, and on what;
- the furnace: heated shot after twenty minutes to an hour and a quarter, its smoke seen from the sea, and a ship
  set on fire by a ball that lodges;
- fire aboard, kept simple: a fire found, fought by a party, put out or spreading;
- the ship against the battery: a battery on low ground silenced by her fire, one on a height hardly touched,
  and the officers saying so;
- the raid: a council in the cabin, the party landed behind the point by the boats of T77, beats ashore as
  seeded rolls (the climb, discovery, the assault, the work on the guns, the withdrawal), and the ship's part
  played in the simulation (covering fire, standing in, recovering the boats).

The playable end is a raid on Erquy's battery, by day or by night: `npm start raid`.

### Demo script (the acceptance test, `test/cli/raid-demo.test.ts`)

1. `npm start raid`. The *Albatross* lies four miles north of Cap d'Erquy at one in the afternoon, as Smith's
   *Diamond* did on 17 March 1796. The wind is west-north-west, moderate. The first lieutenant reads the
   intelligence: two batteries on the heights of the cape with three 24-pounders between them, a detached gun on
   a point at the entrance with no works round it, a furnace for heating shot, troops in the village.
2. "Stand in toward the point." At about a mile and a half the detached gun opens: "The gun on the point has
   opened on us, sir." The master: "That one has no works round it, sir. We can knock it about."
3. "Beat to quarters." "Engage the gun on the point." The carronades are out of range; the long sixes and then,
   closer, the carronades with grape drive its gunners off: "Her fire's slackened, sir: I think they've left her."
   (Smith silenced his in eleven minutes with a frigate's broadside; a sloop takes longer.)
4. Standing on, the batteries on the heights open. "Smoke over the battery, sir. They're heating shot." The
   first lieutenant: "Their height gives them the advantage of us, sir. Our carronades won't reach them up there,
   and if they did, they'd only bury the ball in the earth."
5. A heated ball lodges forward. "Fire, sir! In the fore hold." The firemen of the quarter bill fight it; "Fire's
   out, sir."
6. "Haul off." Out of the arc. "Land the party to take the battery." The council in the cabin: who leads (Mr Lisle),
   how many (thirty seamen and the sergeant's marines if lent), which boats (the cutter and the launch), where (the
   beach behind the point, out of the guns' arc), when (now, while the ship holds their eye), and what to do with
   the guns (spike them, or burst them and blow the magazine). Mr Ashby: "The beach behind the point is a long
   climb, sir, and the troops in the village are nearer it than we are."
7. The boats land the party behind the point (T77's land errand). The beats are told as they happen: "The party's
   ashore, sir." "They're on the slope." The ship stands in to draw the battery's fire and covers the beach.
8. "Firing on the heights, sir! Small arms." "The battery's colours are down, sir." Mr Lisle's party spikes the
   guns; the troops come up from the village; the party falls back to the boats under the ship's grape.
9. "Recall the boats." They are hoisted in. The level ends: the battery silenced, two killed and five wounded. The
   letter to the admiral. Leaving the bay that evening, one gun fires again: "They've drawn the spike from one,
   sir."
10. A second run by night: the furnace cold, the battery surprised, the guns burst and the magazine blown, for a
    longer stay ashore.

## What exists today

- **The shot in flight** (`src/ballistics/flight.ts`, `src/orders/shot.ts`): `loose()` from any point at any
  height, flown in 0.02 s pieces against every vessel's body and every cask; it meets the sea at z = 0. It knows
  nothing of land.
- **What a shot strikes** (`src/ballistics/strike.ts`): a ship as boxes (hull, sails, masts, rigging); the
  umpires' and real damage's rulings (`rulings.ts`, `damage.ts`), with balls that pass through or lodge. A
  ruling looks up the firing gun among the ships only (`rule`, the firer's armament).
- **Guns and laying** (`src/ship/guns.ts`, `src/orders/firing.ts`, `src/ballistics/table.ts`): the gun kinds, a
  carriage's elevation (9° up, 4° down), the gunner's table of elevation for a range from a muzzle's height above
  the water. No 24-pounder long gun; no table for a target above or below the water.
- **Commanders** (`src/orders/commander.ts`): the boat's officer and the opposing captain, each with his own
  dice, his orders through the order system, his sight through `sightOf`.
- **The coast** (T74): `chartedDepth`, `depthAt` (negative is land above the water), `bottomAt`, `loadCoast()` with
  the bay of Saint-Brieuc and Litto3D's 5 m survey round Erquy; ships go aground (CS5).
- **Night** (T77, NB1 and NB2): the sun and moon, the light, the dark's veil in sight. Coming from T77, agreed with
  at-your-peril-ce on 2026-12-16: `ShorePlace { id, name, x, y, seaward? }` in `src/coast/beach.ts` on
  `World.shorePlaces`; the boat officer's errands `land` and `take-off` with `party: { count, names?, kind:
  "passengers" | "armed" }` (an armed man over the bows in 10 s); `WorldSetup.t`; `fixtureBay()` with its east
  point 25 m high and its west 15 m.
- **The scene engine** (T73, `src/exercise/scenes.ts`): pages and choices with effects on the career. No rolls,
  no game time.
- **Work parties** (`src/orders/parties.ts`): men taken from the quarter bill for the pumps and repairs.
- **The career** (T73, T84): the officers with their regard; the flagship's loan of a sergeant's party of marines
  (`fittings`); the launch (`fittings`); the night chosen (`serviceNight`).

## The models

### 1. The battery (`src/orders/battery.ts`; data in `src/coast/batteries.ts`)

A battery is a fixed thing on the land, kept in `World.batteries`, not a vessel:
- **Where:** a point on the coast, its platform's height above datum (read from the coast's grid at that point
  unless the level gives it: on the fixture's east point, 25 m; on Cap d'Erquy, the grid's height, about 50 to
  60 m), and the bearing it faces.
- **Its guns:** each with a kind and a place along the parapet. A new kind, the French long 24-pounder
  (`french-long-24`: a ball of 24 livres, 25.9 English pounds; the gun about 54 cwt, a crew of 11; ESTIMATES), on a
  coast carriage that traverses 60° each side of the battery's facing and
  depresses 8° (ESTIMATE: a garrison carriage on a platform, firing over the parapet en barbette).
- **Its works:** an earth parapet 2 m high above the platform and 6 m thick (ESTIMATE), the platform 12 m deep
  behind it, a guardhouse, a magazine, and perhaps a furnace.
- **Its people:** gunners (a crew for each gun, from the garde-côtes; by day a guard of four or five, by night
  the post of five that the 1756 regulation sets, the rest in the guardhouse or the village), and the troops in
  the district, who come when the alarm is given (model 6).
- **Its state:** quiet, alarmed (manned), firing, slackened (gunners under cover), silenced (no gun that can be
  served), spiked, destroyed; and each gun's own: served, dismounted, spiked (until when), burst.

Erquy in the level, after Smith's letter: the main battery of two 24-pounders and a second of one on the heights of
the cape, about 40 to 50 m up in the coast's grid, and the detached gun on "a very commanding Point of the
Entrance" (the letter's words; a 24-pounder too, ESTIMATE: the letter gives no calibre), exposed: a gun on a
platform with no parapet, which is how a frigate could silence it in eleven minutes. The furnace stands with the main battery (the 1794 furnace at Port-Blanc; its exact place on the cape is
Unverified, so it is put beside the main battery).

### 2. The battery's guns and the shot meeting the land

- **Firing:** the gun captain lays on a target by a new table read for a target above or below the muzzle
  (`elevationTo(kind, shot, range, dz)` in `src/ballistics/table.ts`, solved by flying the ball as the guns
  already do). The battery's guns loose their shot through `loose()` with the battery as `by`. A garrison crew
  reloads a 24-pounder in two minutes (ESTIMATE; a ship's crew in action about 1½).
- **The land stops a ball** (`shot.ts`): each piece of flight is tested against the ground's height beneath it
  (`-chartedDepth`, the land above datum, and the tide's height over the drying ground). Meeting rock or earth the
  ball stops; meeting sand at a low angle it grazes as on the sea. So a ship's shot into the cliff under a battery
  does nothing.
- **The rulings find the battery's gun** (`rule` in `rulings.ts`): the firing gun is looked up among ships and
  batteries (one function, `gunOf(world, by, gun)`).

### 3. The battery struck, and the ship against it

The battery is a target of three parts, each a box: the parapet's face and crest, the guns over it, and the
platform behind it where the gunners stand.
- **The parapet** stops round shot: earth swallows a ball (the research's "round shot hardly harms it"). Grape and
  canister striking it are stopped too.
- **Over the parapet:** a ball or pellets that clear the crest and come down on the platform within its depth
  strike what is there. A ball on a gun's box dismounts it with a chance (ESTIMATE 0.5 for a 24-pound ball, 0.3 for
  a 32-pound carronade ball, which is slower; 0.15 for a 6). Balls and pellets on the platform kill or wound
  gunners by the same mean as on a ship's deck (`meanMen`, `putOut`).
- **Driven off:** each strike within 15 m of the battery in the last minute adds to the gunners' fear; past a
  threshold (ESTIMATE: 4 strikes a minute, or 2 men down in a minute) they take cover and the battery
  slackens: no gun fires for 3 minutes (ESTIMATE). Smith's eleven minutes against the exposed gun come from this,
  with a frigate's broadside of 18s.
- **Silenced:** when no gun is left with its crew and its carriage, the battery is silenced: "The battery's
  silenced, sir."
- **Height decides it.** A battery 50 m up is out of the carronades' reach at any range they can reach it from (9°
  of elevation reaches 50 m up only at long range, where the carronade's ball is spent), its parapet's face is all
  a ship's long gun can see, and balls coming up at it from below mostly bury in the earth. A battery 8 m up is
  hit over its parapet at grape range, and a gun with no parapet (Erquy's detached gun) is hit wherever a ball
  reaches its platform. No rule says "height wins": the geometry and the works do it.
- **The ship's fire at it:** `fire at the battery` (an existing intent; the target named), laid at the platform's
  height (`aimHeight` above the water, by `elevationTo`). The battery is a target of `targetOf` and `gunTarget`.
- **The officers' advice** (model 7).

### 4. The battery's commander (`src/orders/battery-commander.ts`)

Coded, as the opposing captain is, with his own dice (`rngOf`), seeing through `sightOf` (the dark and the fog
included):
- **Alarmed** when he sees a ship of war standing in within two miles by day (one mile at night) under British
  colours or none; when a gun is fired at him or near him; when boats are seen landing within a mile; when the
  party is discovered (model 6); or when the alarm reaches him from along the coast (phase 4). Under French colours
  he is not alarmed until she is within three cables or fires (decided here: the period's ruse; the private signal
  between a battery and a ship is phase 4's).
- **Opens fire** on the nearest vessel of war in his arc within his reach: a mile and a half for a 24-pounder from
  a height (ESTIMATE, the range at which the gunners' table gives about 4° from 50 m up), boats within 1,000 m.
- **Lights the furnace** when alarmed if he has one (model 5), and fires heated shot once it is ready at a ship
  within 1,000 m (ESTIMATE: hot shot was fired at reduced charge and short range).
- **Strikes his colours or runs** when the party storms the battery (model 6, the assault beat).

### 5. The furnace and heated shot (`src/orders/furnace.ts`)

- **Heating:** lit when the battery is alarmed. The first shot is ready after a time drawn on his dice between 20
  and 75 minutes (the research's figures; a large furnace of 60 balls nearer the long end, ESTIMATE). Then three
  balls a minute (three men working it).
- **Its smoke** is seen from the sea by day within the sight of a large thing (`clarity`); the officer of the watch
  reports it once: "Smoke over the battery, sir. They're heating shot." At night it shows nothing (the glow is left
  for later).
- **Heated shot** is a round shot marked `heated` in flight. Struck on a ship's hull and lodged, it sets her on fire
  with a chance of 0.6; through her side and stopped inside, 0.3; on her deck, 0.4 (ESTIMATES: the period called the
  effect "assez aléatoire").

### 6. Fire aboard (`src/orders/fire.ts`), kept simple

- **A fire** has a place (forward, amidships, aft; by where the ball struck), a size (1 at the start), and its
  firemen.
- **Found:** at once if a ball was seen to lodge hot (at quarters the gun crews see it), else after 1 to 3 minutes on
  the ship's dice. The first lieutenant: "Fire, sir! In the fore hold."
- **Fought:** at quarters the quarter bill's firemen (the boarders' second division with the buckets and the
  engine, period practice) fight it without an order; not at quarters the first lieutenant asks to send a party
  ("Shall I turn the hands to it, sir?"), and men are taken by `parties.ts`. Fought by six men or more a fire of size
  1 is out in about 4 minutes (ESTIMATE); each size takes longer.
- **Unfought** it grows by a half every 3 minutes (ESTIMATE). At size 4 it is spreading: the first lieutenant says so
  and more men go to it from the guns. At size 8, the magazine: the ship is lost (the level ends). Fire aboard is
  rare: a sloop fighting a battery with a furnace for an hour expects one or two fires, each put out.
- **Left for later:** smoke and men overcome, the fire in the rigging and sails, flooding the magazine, burning
  vessels drifting (fireships, the prizes burned at Erquy), the surgeon's burns, the umpires' ruling of fire in the
  sham fight.

### 7. The officers' advice (`src/orders/lieutenant.ts`, a new finding)

- **Standing into a battery's arc on a height:** the first lieutenant, once, when she comes within its reach with
  the battery alarmed: "Their height gives them the advantage of us, sir: our carronades won't reach them up there,
  and what does will bury itself in the earth." (After Smith: "their commanding Situation giving them a decided
  Advantage over a Ship in our Position".) "A ship's a fool to fight a fort" is not used: the research found it only
  in quotation collections.
- **A battery on low ground, or a gun without works, in reach:** the master: "That one has no works round it,
  sir. We can knock it about." (or "That one sits low, sir.")
- **Ordered to fire at a battery on a height:** the first lieutenant says it once, then obeys.

### 8. The raid (`src/orders/raid.ts` for the beats; its words in `src/exercise/raid-words.ts`)

The cutting-out structure of `ships-company.md`, section 7, with the ship's part in the simulation.

**The council** (a scene of beats, its choices typed as numbers, the game paused): opened by the order "land the
party to take the battery" (the `storm` intent).
- **Who leads:** the first lieutenant (the best in the assault; the ship then has the master and the second
  lieutenant, and the guns are worked worse: `gunSkill` less 10%, ESTIMATE), the second lieutenant, or the
  sergeant of marines if lent.
- **How many:** twenty, thirty or forty, taken from the quarter bill; the marines if lent go with them. Fewer men
  climb quieter and are discovered less; more carry the assault.
- **Which boats:** the cutter (twenty men), the cutter and the launch if the career has one (forty), each a trip
  for more. T77's `land` errand with `party: { count, kind: "armed" }`.
- **Where:** a `ShorePlace` of the level's: at Erquy the beach behind the point (out of the guns' arc, a 25-minute
  climb, ESTIMATE) or the cove under the cliff (in the detached gun's arc, a 10-minute climb).
- **When:** now, or at a stated hour (after dark, the middle watch).
- **The work:** spike the guns (5 minutes; the French restore a spiked gun in 2 to 5 hours on the battery's dice,
  ESTIMATE from Erquy's "within hours"), or destroy them (burst each with a charge, burn the carriages, blow the
  magazine: 40 minutes, ESTIMATE, with a chance of 0.1 of a man killed doing it, after Cochrane).
- **The flaws pointed out:** each officer whose regard for the captain is above -2 says the flaw he sees in the plan
  as it stands (a long climb with the troops near, the moon up, the party too small for the guard, the boats in the
  gun's arc, the ship short of men at the guns); below that he keeps quiet. The plan may be changed before "carry
  on".

**The beats ashore**, each a seeded roll on the raid's own dice at its time, told to the captain as the ship would
learn it (firing heard, colours seen to fall, a rocket):
1. **The landing:** T77's errand; the surf may delay it or swamp a boat (T77's rule).
2. **The climb:** its time by the place; a fall or noise (ESTIMATE 0.1 a climb, more by night).
3. **Discovery:** the chance the party is seen before it reaches the battery, from the guard's alertness (quiet or
   alarmed), the light (`lightNow`), the party's size, and whether the battery's eyes are on the ship (standing in
   to draw them halves it, ESTIMATE). Discovered, the alarm goes to the troops (model 9's clock starts) and the
   guard is ready.
4. **The assault:** the party's strength (men, the leader, the marines) against the guard's (its men, ready or not,
   slackened by the ship's fire). Won, the battery's colours come down; lost, the party falls back with its loss.
5. **The work:** spike or destroy, for its time; troops may arrive meanwhile.
6. **The withdrawal:** down to the boats; troops arriving before the party is off fire on it (men lost by the time
   they are in reach), unless the ship's grape covers the beach (her guns bearing on the beach within 600 m).
7. **Taken off:** T77's `take-off` errand.

Losses are told by the leader's report on return, written from the beats in the form that went to the *Gazette*.

**The troops** (model 9, kept small): a company in the village (ESTIMATE 60 men), marching once alarmed, at the
time the distance takes (a 20-minute march from Erquy to the cape, ESTIMATE). They are a clock, not men on a map.

**The captain stays aboard** in this phase: the beats are resolved and told, not played choice by choice.

### 9. Orders, through the parser

Each needs an intent, a lexicon frame, fixture lines in every tier, a Jev verb and the model's kind, and joins
`docs/review/rerecord-queue.md`:
- **storm** ("land the party to take the battery", "storm the battery", "send the boats to spike the guns"):
  opens the council, the battery named or the nearest.
- **withdraw** ("recall the party", "bring them off"): the party gives up its work and falls back to the boats.
- Firing at a battery is the existing `fire` intent with a battery for its target; the lexicon learns battery
  names ("the battery", "the gun on the point", "the battery on the heights").

### 10. The level (`raid`, `src/cli/scenarios.ts`)

- **Place and date:** Erquy on the real bay (`loadCoast()`), 17 March 1796 at 13:00 by day (Smith's day); by night
  (`--night` or the menu's second entry), the dark of the moon of 29 November 1796 at 18:00 (T77's night).
- **The ship:** the *Albatross*, with the career's fittings if a career is open, else the cutter and the launch.
- **The batteries:** as in model 1. The troops in the village.
- **Ending:** the party back aboard (or lost), or the sloop out of the bay. "Silenced" (spiked) and "destroyed"
  are told apart. The letter to the admiral says what was done.
- **Par:** the battery spiked and the party back, by the normal way (the master's run: stand off out of the arc,
  land behind the point, spike). The smart way to name and prove (`SMART_WAYS`): draw the battery's eye with the
  ship standing in under French colours while the party climbs, then hoist our own as they go in.
- **For mission 2:** the raid becomes one of the week's episodes (phase 4); the level here is its trial.

### 11. The god view and the captain's view

- **The god view:** each battery's arc and reach, its guns and their states, the furnace's heat (a bar), the
  gunners' fear, the troops' clock, the party's beat and place, fires aboard.
- **The captain's view:** the battery drawn as an earthwork on the land with its guns and colours; smoke from the
  furnace; muzzle flashes. Small; a later ticket if the first pass is poor.

## Work breakdown (test-first, landing after each)

- **BA1. The battery and the land stopping shot:** `World.batteries`, the battery's data on the fixture bay (or a
  fixture of its own until NB5 lands) and Erquy's three; `french-long-24`; `elevationTo`; the ground in `stepShot`;
  `gunOf` in the rulings. Tests: a 24-pounder from 50 m reaches a ship at a mile; a ship's ball into the cliff stops;
  the arcs.
- **BA2. The battery struck:** its boxes, the parapet stopping shot, guns dismounted, gunners down, slackened and
  silenced; the ship's fire at it (`targetOf`, laying for height). Tests: a sloop's grape silences the exposed gun in a
  quarter of an hour; an hour's fire at the battery on the heights hardly touches it.
- **BA3. The battery's commander:** alarm, opening fire, target, rate, colours. Tests.
- **BA4. The furnace and heated shot:** heating, smoke and its report, heated shot. Tests.
- **BA5. Fire aboard:** started, found, fought at quarters and by a party, out or spreading, the ship lost. Tests.
- **BA6. The officers' advice:** the findings of model 7. Tests; the help.
- **BA7. The raid's council and beats, pure:** the plan, the flaws by regard, the beats as rolls with their
  modifiers. Tests over seeds: the odds move as the plan does.
- **BA8. The raid in the world** (after T77's NB7): the party in the boats, the beats on game time, the ship's
  fire read by the assault and the withdrawal, `storm` and `withdraw` through the parser. Tests.
- **BA9. The level and its demo:** `raid` in the menu, the demo script, par and the smart way, `help batteries`, the
  player guide page `docs/player/batteries.md`, the god view's layer.

## As built

- **BA1 (2026-12-17):** `src/orders/battery.ts` (`Battery`, `placeBattery`, `muzzleOf`, `batteryBears`,
  `fireBatteryGun`, `gunOf`), `World.batteries`; `french-long-24` in `src/ship/guns.ts`; `elevationTo` in
  `src/ballistics/table.ts`; the land in `stepShot` (`meetGround`: a ball that comes to land above the water stops
  there, the effect `earth`, its first fall told as a splash short of the target); the rulings weigh a ball by
  `gunOf`. The muzzle stands 2.3 m above the platform. Tests: `test/orders/battery.test.ts` on a headland of its own
  (`battery-support.ts`), to be folded into `fixtureBay()` when NB5 lands. What differs: every ball that meets the
  land stops, sand as well as rock (no graze on a beach); the cliff's foot is as sharp as the grid's 25 m cells allow.
- **BA2 (2026-12-17):** the battery as a target, `worksBody` and `worksStrikes` in `src/ballistics/strike.ts` (the
  parapet 6 m thick and 2 m high, flat-topped; each gun 4 m by 1.2 m; the men's box 12 m deep and 1.8 m high behind
  the bank); `stepShot` meets the works as it meets ships and tells `BatteryStruck` (and a ball into the ground within
  15 m, part `near`); `stepBatteries` in `battery.ts`, run in `stepWorld` after the rulings: dismounting by the ball's
  energy, men by Poisson, `BatterySlackened` and `BatterySilenced`. A ship's guns may take a battery as their target
  (`targetOf`), laid at its crest. Found: the sloop's carronades, lying 450 m off an exposed gun 8 m up, silence it
  in 8 to 11 minutes over seeds 1 to 4 (six to eight of its eleven men down), near Smith's eleven with a frigate; 500 m
  off the battery on the cliff, an hour's fire only buries balls in the parapet. Two things learned in the tests: a
  battery set back from a cliff's edge is shielded by the cliff's lip (the fixture's stands at the edge, as Erquy's
  did); and a ball laid on a battery's middle from level ground cannot clear a 2 m bank and fall among the men, which
  is what the bank is for. Differs: the men are not struck while slackened or silenced (they are under cover or gone).
- **BA3 (2026-12-17):** `src/orders/battery-commander.ts`, `commandBattery`, run in `stepWorld` after
  `stepBatteries`, not in forecasts. He sees by `seeingFrom` (`clarity.ts`: the one rule of sight from any eye; a
  ship's `seeing` now calls it), from 1.7 m above his platform. Alarmed by a ship of war seen within two miles, under
  French colours within three cables, or by shot striking him, falling within 15 m, or laid on him and falling
  anywhere (`BatteryAlarmed`); manned 150 s after by day, 300 s by night; fires on the nearest enemy of war he sees in
  his traverse within a mile and a half (`BatteryOpened`, then `BatteryFired`), each gun every 120 s (±15% on his
  dice), slower with short crews. Found: a ship shows her lights unless darkened (T77's NB3), so at night he sees an
  undarkened ship by her lights at two and a half miles. With the exposed gun firing back, the sloop silences it in 12
  to 17 minutes over seeds 1 to 4 (8 to 11 unopposed).
- **BA4 (2026-12-17):** `src/orders/furnace.ts`. A battery's `furnace` is lit at the alarm (`tendFurnace`, called by
  its commander); its first shot is hot 20 to 75 minutes after, drawn on his dice. From then each shot at a ship within
  1,000 m is heated (`heatedFor`; `BatteryFired` says `heated`), carried on the flight's laying (`heated`) into its
  `ShotStruck` event for the fire aboard (BA5). By day our deck sees the smoke once it is lit, as a thing 20 m above the
  platform, and reports it once (`FurnaceSmoke`, from `watchFurnaces` in `stepWorld`); at night nothing. The furnace
  keeps no count of balls: three men heat more than two guns fire.
- **BA5 (2026-12-17):** `src/orders/fire.ts`. A heated, real ball ruled on her hull (`rule` in `rulings.ts`) starts a
  fire on the fire's own dice (`fire:<ship>` in `world.umpires`, so the umpires' draws do not move): 0.15 for a ball
  lodged, 0.03 for one through (ESTIMATES). The place is by where it struck (thirds of her length). Found at once at
  quarters (the gun crews saw it), else one to three minutes after (`FireFound`); fought by six firemen at once at
  quarters, else a minute later. Differs: the first lieutenant does not ask "Shall I turn the hands to it?"; a fire
  is no matter to wait for an order, so he turns them up. The size grows by a half every three minutes, less 0.4 of
  the growth at size 1 for each man; six men put out a new fire in about four minutes; twelve when it is spreading
  (size 4, about ten minutes unfought, `FireSpreading`); at size 8 (about 15 minutes unfought) the ship is lost
  (`FireLost`, `Vessel.burnt`; ending the level is BA9's). The men are not taken from the guns. Measured: the sloop
  lying still 800 m under a 24-pounder battery with a furnace for 80 minutes, over seeds 1 to 6: 0 to 4 fires, every
  one put out. The battery hits a still ship about one shot in two at 800 m (some 45 hull hits in 80 minutes): the
  raid's balance, in BA9, has to look at that.
- **BA6 (2026-12-17):** the words. The officer of the watch: "The battery has opened on us, sir!" and the furnace's
  smoke ("That's a furnace: they're heating shot."); the first lieutenant: the fire slackening, the battery silent, and
  the fire aboard by its place (fore hold, main hold, after hold by the bread room), "The firemen are at it." at
  quarters, else "I'm turning the hands up to it."; spreading, out, at the magazine. The alarm and each gun fired are
  not told. Two remarks (`findings.ts`, checked in `lieutenant.ts`'s `batteryChecks`), each once while the matter
  stands: `battery-height`, the first lieutenant's, within the battery's reach while it is alarmed and stands 20 m or
  more above the water; `battery-low`, the master's, of one lower or with no works. Found: an open question holds a
  remark back, and in soundings the master's first question is to bend the cables (T75's `cables-unbent`). Differs:
  "ordered to fire at a battery on a height" is not built here; it comes with the order to fire at a battery, which
  the raid's level needs (BA9), and so does `help batteries`, as no player can meet a battery before then.
- **BA7 (2026-12-17):** `src/orders/raid.ts`, pure: `RaidPlan` (leader, 20/30/40 men, marines, boats, place, spike or
  destroy, the hour), `RaidSituation` (what the beats read of the world: the climb, the arc, the dark and the moon,
  the guard and its alarm, the ship's fire and her drawing their eyes, the troops' march, the grape on the beach),
  `rollRaid` (the beats on the raid's dice, with their times and losses) and `flawsIn` (each officer's flaw, said if
  his regard is -2 or better: the first lieutenant too few men for the guard, the second lieutenant a long climb
  with the troops near, the master the boats in the arc, the daylight or the moon, and the guns short of men with
  the first lieutenant away). Differs: destroying the guns spikes them first, so a party cut short by the troops
  leaves them spiked (`done`, and `destroyed` apart); the way down takes 0.4 of the climb, not the plan's unstated
  figure. Measured over 1,000 seeds at Erquy by day (30 men, the first lieutenant leading, a 25-minute climb, the
  guard of 22 quiet, troops 20 minutes off): discovered 0.33, taken 0.76, the troops up before they are off 0.30,
  4.8 men lost on the mean; by night or with the ship drawing their eyes, discovered 0.15 to 0.17 and taken 0.80;
  the guard alarmed, taken 0.56 and 9.1 lost; twenty men, taken 0.61; forty, 0.84; destroying, the troops up 0.88
  and 9.4 lost, 4.9 with the grape on the beach. `poisson` is now one function in `core/rng.ts` (it was copied in
  `rulings.ts` and `battery.ts`; the same draws).
- **BA8a (2026-12-17):** `src/orders/raid-ashore.ts`, the raid in the world. `beginRaid(world, plan)` puts the
  armed party (`raiders`, the men and the marines) in the boat on the boat rope by T77's `land` errand;
  `World.raidGround` holds the level's climbs by place and the troops' march and number. `stepRaid` (in `stepWorld`)
  runs the beats on game time, each reading the world when it comes: discovery at the landing (the dark, the moon,
  the battery's alarm, the ship drawing its eyes: within its reach and seen by it); the assault at the top (the guard
  is the battery's men left, and the troops if they are up; ready if alarmed or the party seen; fewer if slackened
  or silenced); the guns spiked (the battery silenced), then burst if destroying and the troops not up; down to the
  beach; the troops' fire on them while ashore, a quarter as much with the ship's grape on the beach (`coversBeach`:
  at quarters, her guns run out on the side bearing on it, within 600 m). The troops are alarmed by discovery, the
  assault, or the battery's guns heard (`Battery.opened`). `recallRaid` brings them down. The boat is sent in to wait
  for them as soon as she is back on the boat rope (the `take-off` errand), and waits beached; while they are up the
  cliff the party's place is the battery's. `raiseAlarm` and `batterySees` are exported by the commander;
  `Battery.district` added for T88's alarm along the coast. Events `RaidDiscovered`, `RaidAssault`, `RaidTaken`,
  `RaidRepulsed`, `RaidExplosion`, `RaidAtBeach`, `RaidTroops`, `RaidReported`, with no words yet (BA8b). Found: on
  the fixture bay with the sloop 1.8 km off, the boat's round trip after landing leaves the party 15 to 20 minutes
  under the troops' fire at the beach, and 12 to 27 of 30 men are lost over seeds 1 to 6; T77 is building a "land and
  wait" errand (NB11, the boat lying off until they come down), and the raid will use it.
- **BA8b (2026-12-17):** the orders and the council. Intents `{ kind: "storm"; battery?; work? }` and
  `{ kind: "withdraw" }` (`readRaid` in `deck-lexicon.ts`, before the landing's frames; fixture groups
  `storm-battery`, `storm-destroy`, `storm-named`, `withdraw-party`; queued for the re-record). The council
  (`src/orders/raid-council.ts`, `World.council`): opened on the battery named or the nearest, with the defaults (the
  first lieutenant, thirty men and the marines lent, the cutter, the place out of the arc with the shortest climb,
  spike, now); each item changed by number; "after dark" is the first moment the sky is dark within a day, and the
  raid then waits in `World.raidDue` until it comes; the flaws are seen as the plan will be at its hour, with the
  officers' regard from `RaidGround.regard`. In the session (`src/cli/raid-deck.ts`) every line goes to the council
  while it sits, and the clock stands still. The words are in `src/present/raid-words.ts` (the plan put them in
  `src/exercise`; the officers' names are the present layer's); the raid's events are told by the officer of the
  watch, and the leader's report by him or the first lieutenant. `help batteries`, `docs/player/batteries.md` (guide
  item 28). Differs: the boats are not an item (the cutter takes the party in one trip, as T77's errand lands any
  count); the second lieutenant speaks as the officer of the watch, as the game has no voice of his own.
- **BA9a (2026-12-17):** the garrison's laying ("Decided here" 9): `BatteryGun.estimate`, judged in
  `fireBatteryGun` when it is given dice (with none, the tests' exact laying for the true range), corrected by
  `watchBatteryFalls` at the start of each step of its commander. The battery's falls no longer pile up in
  `world.gunnery.falls` (each ship's `watchFalls` took only its own).
- **BA9b (2026-12-17):** the level on the real bay, `npm start raid` and `raid-night` (`src/cli/raid-level.ts`), the
  world's origin the coast's own. The sites are read from the grid about T74's post on the cape (`cap-erquy`): the
  battery on the cape (`erquy`, T88's id; two 24-pounders and the furnace, 100 m west of the post, 59 m above datum,
  facing 300°), the battery above the town (`erquy-town`, one gun, 63 m, facing 250°) and the gun on the point
  (`erquy-point`, exposed, on the western shoulder at 35 m, facing 315°), all of district `erquy`. Landing places:
  the grid has only one beach about the cape with sand from its head down to a fathom of water, the cove on its
  south-west face (12 minutes' climb, in the town battery's arc); the north side's beaches have drying rock before
  them, and a boat landed there sat on the rock at low water and could not get off. The second place is the strand
  below the town, Erquy's sand flat, out of every arc but drying 750 m out, a 20-minute climb, the village 600 m off.
  Found: a place must stand at the head of its beach (T77's convention), or a boat coming in near high water never
  takes the ground and never lands. `RaidGround.marchFrom` gives the troops' march by place (8 minutes from the
  strand, else 20). The boats under the guns (the flaw, and the council's order of places) now means any battery's arc
  within its reach (`underTheGuns`), not only the target's. "Storm the battery" with no battery named means the
  level's (`World.raidLevel`) before the nearest. The level ends (`watchRaidLevel`, `RaidEnded`) with the party back
  aboard, the ship burnt, or the ship more than six miles from the battery with nothing in hand; the session then
  gives the captain's letter to the admiral (`raidLetter` in `src/present/raid-words.ts`) and ends the level, as the
  first command's does. `raidResult(world)` for T88, null until a party is sent; killed are 0.3 of the men lost
  (ESTIMATE) and a spiked gun is reckoned served again six hours on (`SPIKE_HOLDS_S`; the game does not yet draw the
  spike). Measured, seed 2, the cove by day, the ship hove to a mile off in deep water: carried and spiked, back
  aboard two hours after the boat left, five killed and thirteen wounded of thirty: the troops' fire at the beach
  while the boat goes back to the ship and in again, which NB11 (the boat lying off) is to mend. Not yet: the career's
  fittings and marines, par and the smart way, the demo test, the god view's layer (BA9c, BA9d).
- **BA9c (2026-12-17), the boat waits:** the raid lands its party by NB11's errand, `sendToLand(..., { wait: true })`:
  the boat lies off outside the surf and runs in when the whole party is back at the place, with no second errand.
  Measured over seeds 1 to 6, thirty men spiking, on the fixture's point and at Erquy's cove (the ship hove to a mile
  off): 3 to 14 men lost, most runs 3 to 6, against 12 to 27 when the boat went back to the ship first; the battery
  carried in 9 of the 12. Smith's own loss at Erquy was two killed and five wounded.
- **BA9d (2026-12-17), batteries from the deck** (the T90 agent's UAT, fault 1): `targetOf` (clarity.ts) knows a
  battery, its platform and four metres of works above the tide, so the one rule of sight sees it; `perceive()` lists
  the batteries among the marks; `BatterySpec.aliases` gives other names (Erquy's: "the battery" for the one on the
  cape, "the point gun", "the town battery"), read into the orders' context. "Engage" or "fire at" a battery lays the
  guns on it and fires as they bear, with no manoeuvre (deck.ts); any order that would steer for one is answered that
  it is ashore (compile.ts). No new intent: the target is a mark's id, so no re-record is owed.
- **BA9e (2026-12-17), the T90 agent's UAT, faults 2 to 10:** the troops' fire never takes more men than were
  landed; all lost, the raid ends with `lostAll`, `RaidPartyLost` ("I fear the party's taken"), the level as "lost",
  and `raidResult` counting the rest missing. "Recall the party" in the boat: still alongside embarking, they stay
  aboard; away, the boat's errand is dropped and `obeyRecall` brings her back, and the party is aboard once she is on
  the boat rope (the leader: "We never got ashore"). The party goes in the boat on the boat rope, as many as she
  carries (`boatCarries`, Decided here 10); with none alongside, `carry on` puts the plan in `raidDue` for now, sent
  when a boat is (`RaidAway`), and the first lieutenant says so. `raidLevel` sets `damage = "real"`. While the first
  lieutenant leads a party ashore the session's `standIn` gives his lines to the officer of the watch.
  `LandingReported` for the raiding party and `RaidAtBeach` at night are not told. The letter tells a fight with the
  batteries (fired on, which silenced) with or without a landing, and the loss is the party's and the ship's
  together (`rulings.killed`, `wounded`); the raid's share killed is real damage's `KILLED_SHARE`. "What work is in
  hand?" begins with where the party is (`raidWork`).
- **BA9f (2026-12-17), found playing the demo:** the assault's losses are capped at the party's strength (one left
  standing if the battery is taken), and the troops' fire does not run during the assault, so a party cut down
  storming the battery is lost when the assault is over (`RaidPartyLost` with `where: "battery"`, "their colours are
  still flying"), not in its first second with the beach's words. `Raid.lostAt` says where. The letter tells the
  sloop fired on before the party is sent, and a party lost in the assault as "overpowered in the assault".
- **BA9g (2026-12-17), found playing the demo:** the deck is told when the party lands (`RaidLanded`, "The party's
  ashore at the cove under the cape, sir", by day only: the boat's own report comes at the end of her errand and is
  not told for the raiders). "What work is in hand?" with the party in the boat coming off says so. The letter brings
  in the troops only if they were up (`Raid.lostToTroops`), and says once that the sloop was standing in.
- **BA9h (2026-12-17), the raid's boat:** under real damage our own swamped cutter was ruled to have struck
  (`strikesWhy` now never rules our own boats); with the raid's boat lost on the rocks (NB15's `boatLost`) the party in
  her or waiting for her is lost (`lostAt: "boat"`), and the letter says the boat bringing them off was lost.
- **BA9i (2026-12-17), the demo as built** (`test/cli/raid-demo.test.ts`, seed 1). It differs from the script above:
  - The ship cannot stand straight in: rocks lie from 2.5 to 4.5 km north of the point, between a kilometre west of
    it and a kilometre and a half east, and the master warns of them. She goes down the west side (south-west by
    south, then south).
  - The party is sent first. The troops march when the battery on the cape opens (twenty minutes to the cove, eight
    to the strand), so a party sent after the fight finds them waiting: played that way the party was lost entire.
    As built, the ship heaves to outside the batteries' two miles, sends the party to the cove, and stands in to
    engage the gun on the point when the deck sees them ashore, drawing the batteries' fire while they climb (the
    script's "now, while the ship holds their eye"). The cape battery is carried and spiked, the party comes down,
    the ship heaves to for the boat, and the letter follows.
  - The carronades reach only some 840 m, so she closes the point to about 800 m to engage it.
  - The night run (step 10) is held for the boats' owner's NB21 (a boat held aground, and the slow search for her way
    home): probed, the battery is surprised and spiked, and the troops are up before its guns can be burst
    (destroying takes 35 minutes, the troops' march 20 from the assault: BA7's measure, cut short 0.88), so "the guns
    burst and the magazine blown" was not what the raid gave at Erquy. Mended by Decided here 12: by night the assault
    on a surprised guard is heard only half the time, and unheard the work is heard halfway through.
  - The night run, now in the demo test (NB21 on main): darkened, the cables bent, anchored about a mile off the
    cove, the cutter hoisted out and the party sent to destroy the battery. At seed 3 it is carried unheard, the
    guns burst and the magazine blown at 21:04, the party back at 22:01; some twenty seconds of play. Over seeds 1 to
    6 the guns were destroyed at 3, 5 and 6; at 1 and 2 the assault was heard and the troops came up first; at 4
    the party was seen and beaten back.
- **BA9j, the god view's layer (model 11):** the frame gains `batteries` (each one's place, facing, arc, the
  commander's reach, its state, its gunners and those down, each gun's state, and the furnace cold, heating or hot)
  and `raid` (its battery, stage, landing place, the men landed and lost, the work, whether discovered, and the
  troops quiet, marching with the seconds until they are up, or up). The state is silenced, else slackened (driven
  from its guns), else firing once it has opened, else manned, else alarmed while it mans its guns, else quiet. The
  page draws each battery's arc out to its reach, faintly filled in its state's colour, a square at its middle, its
  line of words, and under it the raid's line (`tools/viz/src/batteries.ts`, tested in `test/viz/batteries.test.ts`;
  the frame in `test/inspect/battery-frame.test.ts`). A layer of its own, "batteries and the raid", on by default.
  - Differs: the furnace's heat is a word, not a bar, and the gunners' fear is shown as "driven from its guns" while
    it lasts, not as a figure. Fire aboard is not in this layer (the ship's own panel has it).
  - Under the captain's eye the whole layer is left out (`ENEMY_LAYERS`): a battery's alarm and the raid ashore are
    what the captain learns only by his officers' reports.
- **The marines lent from the flagship (the career's fitting):** `RaidLevelOptions.marines` puts them in the raid's
  ground, where the council already reads them: they go with the party, and the sergeant may lead it.
  `raidOptionsFor(career)` (`src/cli/raid-level.ts`) gives a sergeant's party, twelve (`MARINES_LENT`, ESTIMATE:
  a sergeant, a corporal and ten privates), when the career holds the admiral's loan (`LENT_MARINES`,
  `src/exercise/interlude.ts`, the flagship scene). Nothing starts the raid from the career yet: T88's chain of the
  mission will call it. The boat's crew lent with them changes nothing yet.
- **A coast that was warned, played (2026-12-29; `src/orders/raid-warned.ts`):** `RaidLevelOptions.warned` (`npm start raid -- --alarmed`; from the week,
  `Week.alarmed`; kept with the day in the game's header). Three causes and no factor:
  - **The guard doubled and awake:** as many soldiers as gunners put into each battery (`doubled`), in the assault only, for they serve no gun; and the climb
    watched as an alarmed battery watches it (`RaidSituation.watchful`). A party not seen still surprises them.
  - **A picket of twelve on the strand** (`meetPicket`): it sees those landing 95 times in a hundred by day, 50 in the dark, 80 with the moon up, and half as often in
    the dark where royalists can answer its sentry. It fires on them, the alarm is given, and it is one with the guard from then on. `watchPicket` has the lookout report it.
  - **The soldiers under arms in the village:** they save the time of turning out, a quarter of their march. (As first built they stood at the near end of it, and the march was halved.)
  - **Two things that a party told of all this does otherwise** (T278). Beaten off by a guard that it knew to be doubled, it falls back at the first fire, and loses a tenth and not three tenths. And
    seen or heard on the climb, with more than twice its own number in the battery (`tooMany`), it does not go on at all: it comes down again, and the officer of the watch says so (`RaidTurnedBack`). The first lieutenant says at the council that he means to.
  - **What is said:** the orders do not call the guard quiet; the first lieutenant says at the council what they have made ready and what it means (`warnedWords`), and proposes
    the cove, which has no picket. When the picket sees the party, the officer of the watch says that a recall would still bring them off.
  - **The user's figures** are two fifths less likely, and twice the killed and wounded (T278). As first built the losses were four times as many. The three causes above were chosen, and their figures set, to
    come to twice at the cove: they are ESTIMATES fitted to a wanted figure, and not found in a source.
  - **Measured** (`npx tsx scripts/raid-royalists.ts --coast quiet,warned --men 0,50 --seeds 1000`, 1,000 raids a case, the ship a mile off, nobody recalled): the battery carried in a hundred, quiet and
    then warned; then killed and wounded in a raid, quiet and then warned.
    - The cove by day, to spike: none, 79 and 48, 0.8 and 2.1 against 1.7 and 4.5; fifty, 94 and 78, 1.7 and 4.6 against 3.2 and 8.7.
    - The cove by night, to spike: none, 80 and 49, 0.8 and 1.9 against 1.5 and 3.9; fifty, 96 and 82, 1.1 and 2.9 against 2.2 and 5.7.
    - The cove by day, to destroy: none, 79 and 48, 2.2 and 5.9 against 2.2 and 5.8; fifty, 94 and 78, 3.4 and 9.1 against 3.9 and 10.4. The guns are never destroyed by day, on either coast.
    - The cove by night, to destroy: none, 80 (destroyed 38) and 49 (none), 2.0 and 5.5 against 2.2 and 5.7; fifty, 96 (destroyed 46) and 82 (none), 3.2 and 8.5 against 3.7 and 9.7.
    - The strand by day, to spike: none, 76 and 2, 3.3 and 7.4 against 2.0 and 5.5, for the picket sees them and they turn back; fifty, 88 and 24, 4.8 and 13.0 against 8.7 and 23.4.
    - The strand by night, to spike: none, 78 and 22, 2.3 and 5.0 against 2.3 and 6.1; fifty, 93 and 61, 2.7 and 7.3 against 5.0 and 13.4.
    - **So** at the cove, to spike the guns, a warned coast costs twice the men, with the royalists and without. To destroy them it costs little more than on a quiet coast, for there the party already stays until
      the soldiers come. The strand by day with none of the royalists is still nearly hopeless, but the party is no longer lost there.
  - **Erquy sitting up for her (2026-12-30, the user's rule for the second raid of the week; `RaidLevelOptions.sitting`, from the week `sitUpFor`; kept with the day in the header):** half of the warned coast by its causes. Half as many soldiers again as gunners (`guardAdded`: 33 for 22),
    and awake (`awaited`). No picket, and the village's soldiers in their billets. The party knows it, and so does as one that was told of a double guard: it falls back at the first fire, and turns back from odds of two to one. The noise of the first raid is taken out of the week's attention there (`rousedForRaid`), so that it is not counted
    twice. The half was chosen before it was measured, and not altered after.
    **Measured** (`npx tsx scripts/raid-royalists.ts --coast quiet,sitting,warned --men 0,50 --seeds 1000`): carried in a hundred, before and after; then killed and wounded, before and after. The rule for a raid left to chance is one fifth less likely, and half as many killed and wounded again.
    - The cove by day, to spike: none, 79 and 60, 0.8 and 2.1 against 1.0 and 2.4; fifty, 94 and 86, 1.7 and 4.6 against 2.2 and 5.8.
    - The cove by night, to spike: none, 80 and 60, 0.8 and 1.9 against 0.9 and 2.3; fifty, 96 and 88, 1.1 and 2.9 against 1.4 and 3.7.
    - The cove by day, to destroy: none, 79 and 60, 2.2 and 5.9 against 2.0 and 5.3; fifty, 94 and 86, 3.4 and 9.1 against 3.6 and 9.5.
    - The cove by night, to destroy: none, 80 (destroyed 38) and 60 (27), 2.0 and 5.5 against 1.9 and 5.0; fifty, 96 (46) and 88 (39), 3.2 and 8.5 against 3.3 and 8.7.
    - The strand by day, to spike: none, 76 and 55, 3.3 and 7.4 against 2.9 and 7.7; fifty, 88 and 76, 4.8 and 13.0 against 5.0 and 13.5. By night: none, 78 and 56, 2.3 and 5.0 against 2.3 and 5.9; fifty, 93 and 84, 2.7 and 7.3 against 3.1 and 8.2.
    - **So** at the cove it is a quarter less likely with none of the royalists and a tenth less with fifty, and to spike the guns costs a fifth to a quarter more men, and not a half. To destroy them costs about the same, for most are hit by the village's soldiers, and a party beaten off is never there to meet them.
  - **A quiet coast is unchanged:** no die is drawn otherwise, and the script gives the same figures, line for line, as `main` did before.
- **Royalists in the raid (`the-royalists.md`, R4, 2026-12-28):** `RaidLevelOptions.royalists` (`npm start raid -- --royalists 60`,
  kept in the game's header; from the week, `Week.royalists.fit`) puts them on the raid's ground, and `RaidPlan.royalists` is
  how many go. With none, no die is drawn otherwise and golden is unchanged.
  - **Changed 2026-12-30** (T289; `all-her-boats.md`, "The raid"): forty-seven go at the most, with ten of ours and no marines, in the launch, the cutter and the jolly boat, which land fifty-seven in one trip. They are worth what the seventy were. What follows is as it was built and measured before that.
  - **Fifty at the most go, with twenty of ours** (the user, 2026-12-28; `MOST_ROYALISTS`). The rest stay aboard.
  - **What they bring.** Numbers: one is worth a seaman in the assault (ESTIMATE). The ground: they lead the way up, and there is no
    stumble or dropped musket on the climb (`noiseChance`). Their French: in the dark a sentry who challenges them is answered in his own
    language, so only ours count towards the party's being known (`discoveryChance`). By day all of them are seen. No new figure was made for these.
  - **Whom a hit finds** (`hit`; the user, 2026-12-28): one of theirs nine times in ten while twenty or more of them are on their feet, evenly under
    that, ours when none are left. A die for each man, drawn only with royalists in the party. The party's total loss is what the rules make it.
  - **The boats** (`tripCarries`): the cutter with the launch, and the jolly boat (and till T289 a second cutter, whose places stand till the user answers: all-her-boats.md), a tenth more in each than the raid has
    otherwise, sitting close: seventy, the figure the user goes by, so that they go in one trip. With a boat stove there are two: the party goes by
    loads (`Raid.loads`, each a shore party of its own), ours in the first. Each later trip may be seen, at half the chance of the climb
    (`BOATS_SEEN`, ESTIMATE). Coming off, the boats are filled each time (`fillBoats`), the hurt and the dead first, the officer in the last. Some
    may be brought off and the rest lost (`Raid.partLost`). The first lieutenant proposes one trip (`inOneTrip`): measured before the rule
    of fifty, ninety sent by two trips cost 29 of theirs in a raid at the cove, and forty-four in one trip cost 4, for the battery carried 97 times in a hundred
    against 93. Those who wait on the beach for the boats are the ones the troops find.
  - **The dead** are left if the party was beaten back or lost a third of those landed (`CUT_UP`, ESTIMATE).
  - **Measured** (`npx tsx scripts/raid-royalists.ts`, 300 raids a case, the ship a mile off and undisturbed, nobody covering the beach with grape).
    The battery carried in a hundred; then killed and wounded in a raid, on the average, in all, and how many of them were ours. The user expects some 5
    and 15 with or without royalists. Nothing was tuned to that.
    - The strand by day, which the first lieutenant proposed until 2026-12-29: none, carried 75, 3.3 and 7.5, all ours (and 1.5 taken); sixteen, 80, 3.6 and 8.2, ours
      6.1; thirty, 84, 4.2 and 10.2, ours 3.0; fifty, 88, 4.8 and 12.9, ours 2.2.
    - The strand by night, to spike: none, 77, 2.3 and 5.1; fifty, 93, 2.6 and 6.8, ours 1.1. To destroy: none, 77, 3.2 and 7.6; fifty, 93, 4.3 and 11.4,
      ours 1.6. The guns were never destroyed from the strand, nor by day: the troops are up first.
    - The cove by day, to spike: none, 78, 0.9 and 2.1; fifty, 95, 1.7 and 4.6, ours 0.7. To destroy: none, 78, 2.2 and 6.0; fifty, 95, 3.4 and 9.2, ours 1.2.
    - The cove by night, to spike: none, 79, 0.8 and 1.9; fifty, 96, 1.1 and 2.9, ours 0.4. To destroy: none, 79 (destroyed 38), 2.0 and 5.5; fifty, 96
      (destroyed 47), 3.2 and 8.5, ours 1.1.
  - The measure times the boats' passages from passages rowed in the game; a boat that takes the ground on the ebb at the strand is not in it.
    `--real N` plays the raids with the boats steered.
  - **With the coast's guns able to fire** (`npx tsx scripts/raid-guns.ts`, 2026-12-28; 40 raids a case, played whole, the boats steered, the ship at her anchor; to spike;
    by day under French colours, by night darkened). The first lieutenant then proposed the strand, because the cove lies in the arc of the gun above the town. **By these figures the cove is the better place all the same,** and since T278 he proposes it
    (`placesFor`, the least climb with no picket) and says why, once: what he can see is the shorter climb, and that the strand lies under the village.
    The battery carried in a hundred; then killed and wounded in the party; then hurt aboard the ship.
    - By day, none of the royalists. The cove, the ship a mile off and that gun manned from the start: 65, 1.1 and 2.9, 1.2 aboard (some 43 shot fired, one of them into her). The cove, a mile and a half off, out of its reach: 55, 1.6 and 3.9, none.
      The strand, half a mile off in no gun's arc: 63, 3.6 and 6.6 (and 3.3 taken), none. The strand, a mile off, which is in the arc: 63, 3.8 and 6.5 (3.9 taken), 1.8.
    - By day with fifty: the cove a mile off 93, 1.8 and 5.0, 1.3; a mile and a half off 85, 2.3 and 6.2, none; the strand half a mile off 83, 6.0 and 15.6, none; a mile off 83, 6.0 and 15.5, 2.3.
    - By night the gun, though manned, never saw the ship at a mile and never fired. The cove 65, 1.4 and 3.4; with fifty 98, 1.6 and 4.1. The strand 43, 5.0 and 9.1 (4.4 taken); with fifty 68, 6.1 and 16.3.
    - **How sure:** the killed may be out by some 0.4 at the cove and 0.6 to 1.2 at the strand, the wounded by 1 and by 1 to 3, so the difference in losses is sure. The battery carried may be out by 15 in a hundred: by day the two places cannot be told apart
      by it, nor a mile from a mile and a half; by night with fifty the cove is plainly the better, and with none it is likely.
    - **What the game leaves out, and it bears on this.** (1) No battery fires on a boat (`enemyOfWar`), so the danger he and the master warn of, the boats under the gun, is not in the game. Made to fire on them by the script when it had no ship to fire on, the
      gun put a ball into a boat about once in two raids by night. What that would do to those in her is not ruled. The gun cannot be lowered enough to reach the last 470 metres or so before it, the cove's beach among them.
      (2) The village marches at the guns of the battery being stormed, and not at the others. If it marched at the gun above the town, firing on the ship from the start, the raid would fail more often than not by either place: the cove from a mile off 18,
      6.5 and 12.3 (5.5 taken), with fifty 43, 8.2 and 22.4; the strand from a mile off 18, 7.0 and 9.7 (9.3 taken), with fifty 43, 8.8 and 23.8. So a captain who lies out of that gun's reach or arc is right to.
      (3) The raid discovered alarms only the battery it is made on. The coast's signal posts are stepped before the raid in `stepWorld`, and its alarm never comes to them: in none of these raids was the gun above the town called out by the raid.
- **The party is missed from the ship (T302, 2027-01-02;** `src/orders/raid-hands.ts`). Till then a party ashore stood at her guns too, and its losses were never hers.
  - **Who is missed.** From the time the boats leave her until they are back: the seamen who land, the officer who leads them, and a third of the crew of each boat that goes, who stay with her at the beach (four in the launch,
    four in the cutter). Thirty ashore are thirty-eight out of a hundred and twenty-one. They are drawn as any party is, the hands to spare first, then the sail trimmers she can spare, then the gun crews, whether or not she is at quarters,
    so that they work no gun, haul on nothing and are not there to be hit. The marines lent and the royalists are none of hers.
  - **Their losses** go into the ship's own count when the raid is over, for the rest of that day: killed, wounded and taken. The letter and the raid's result count them once (`Raid.reckoned`, `shipLosses`). "How many men have we lost?" gives ours, then the
    marines and the royalists by themselves, then those left ashore. Nothing is carried from day to day in the career's week.
  - **What he says of it:** one line with the plan, by the rules she would fight by (`gunsLeftBy` tries it on a copy of her), and again only if the party is changed and the answer with it. With twenty or fewer there is nothing to say.
    With thirty four of the nine crews are short of men, and with forty all nine, at half their number. No gun is left without a crew unless she has lost men already; then he names the guns.
  - **Measured, the same seeds before and after.** *By the usual plans nothing moved at all.* The demo by day (par) and the smart way, twenty seeds each: the same raid for raid, 17 of 20 spiked for 76 men and 15 of 20 for 79. So is the party sent from a ship at anchor, by day and by night, by either place,
    with fifty royalists and with none (`scripts/raid-guns.ts --wake town`, 24 seeds a case). In these she fires no gun.
  - **Found by the way, and not of this ticket:** over those twenty seeds the smart way is no better than par (15 spiked against 17, 79 men against 76). Its proof stands on seeds 5 to 8 alone (`test/cli/raid-demo.test.ts`).
  - **With the ship engaged it costs what it should** (`scripts/raid-guns.ts --fight`, 24 seeds a case, the figure in brackets twice its standard error): French colours until the party is in at the battery, then her own, and her broadside on the gun on the point at 600 m until they are aboard.
    Our rounds a minute; the share of the time that the gun was kept quiet; our killed and wounded aboard:
    - nobody away: 6.5 (0.2), 84 in 100 (4), 10.2 (2.2), before and after;
    - twenty ashore: 6.5, 80, 7.9 before; 6.4 (0.2), 81 (4), 8.0 (2.4) now;
    - thirty: 6.7, 82, 7.4 (2.1) before; 5.0 (0.2), 61 (8), 11.3 (2.7) now;
    - forty: 6.5, 79, 9.5 (2.7) before; 2.7 (0.3), 30 (6), 15.4 (2.6) now;
    - ten of ours with forty-seven royalists: 6.7, 80, 8.8 before; 6.7 (0.2), 80 (4), 8.6 (2.4) now.
    The battery was carried as often as before in every case (17, 20, 18 and 23 of 24), and the party lost no more than chance. So twenty cost her nothing, and forty more than half of her fire. Nothing was tuned.
  - **Left.** A raid on another battery in the career's week is reckoned without the ship (`storming.ts`) and is as it was.
- **The written orders and the aims (tickets.md T93, the user's UAT of 2026-12-17):** `raid` and `raid-night` open
  with the commodore's orders, after Smith's raid of 17 March 1796 (`raidOrders` in `src/cli/raid-level.ts`, on
  `World.levelOrders`): the convoy under the batteries, the cape's bearing and distance from her start, the three
  batteries and their reach, the rocks north of the cape, the two landing places and the troops, by night "go in
  after dark", any colours she judges proper, the rocket when the battery is carried, and the end. The places framed
  are the three batteries and the cove. `raidStep` (`src/orders/raid-aims.ts`, in `LEVEL_STEPS`) gives the aim of
  the moment and the first lieutenant's reminder: by night, darken ship; then close the cape outside their guns and
  hoist out the cutter, with the cove's bearing; the boat alongside, land the party; at the council, settle the
  plan; once the party is away, no reminder (events tell the rest).
- **Owed, the spike drawn:** a spiked gun is served again after `SPIKE_HOLDS_S` (six hours, ESTIMATE), which
  `raidResult` reports as `spikedUntil` for T88's week; within the level it never comes, as the level ends when the
  party is back aboard.

## Decided here (for the user to overrule)

1. **Spiking counts for par** (the raid's, and mission 2's "one battery or post destroyed"): Smith's Erquy raid was
   gazetted for spiking. Destroying the guns counts better and stops the battery firing again. By night too: the
   user's decision at the interview of 2026-12-17 (17:50), the night's odds kept as tuned (Decided here 12, 0.44 of
   unseen raids destroy the guns); destroying scores better in the letter and stops the battery for good.
2. **Under French colours a battery holds its fire** until she is within three cables, fires, or lands boats.
3. **A fire unfought can take the ship**, at the magazine after about twenty minutes; at quarters the firemen fight
   it without an order, so it seldom comes to that.
4. **The captain stays aboard** during the raid in this phase; going ashore himself comes with the ship's company
   (`ships-company.md`, "When the captain goes"). The user's decision at the interview of 2026-12-17 (17:50): kept
   as built.
5. **Erquy as Smith found it:** two batteries on the heights with three 24-pounders, and the detached gun (a
   24-pounder, ESTIMATE) on its commanding point without works. The furnace with the main battery.
6. **Both day and night**, one level with a night variant.
7. **The officers' words are Smith's,** not "a ship's a fool to fight a fort", which the research could not source.
8. **The troops are a clock,** not men on a map, until the map of the shore (decided 3).
9. **A battery lays as a ship's gun captain does, the roll apart** (on define-captain-chart-design's word,
   2026-12-17, passing on the user's review of BA5's measure). Each gun's captain judges the range by eye with the
   ship's error at the garrison's skill (`judgedRange`, `crew/laying.ts`), lays for it, and corrects it from where
   his shot falls (`correctionShare`, as `firing.ts` does). No source gives a battery's hits (the research note,
   `docs/references/gunnery.md` 4.5, found none for ships either), so the steady platform is its only advantage over
   a ship's gun: no roll to fire on. Before this he laid for the true range, and hit a sloop lying still at 800 m with
   0.56 of his shot; now 0.31 (0.07 and 0.03 at 1,500 m), over seeds 1 to 6 (`test/orders/battery-aim.test.ts`).
10. **What a boat carries** (the T90 UAT, fault 4: the cutter stove, the jolly boat alongside). The raid's own boat,
    the first cutter, stands for the cutter and the launch (the design's "Which boats") and carries forty; any other
    boat two men for each foot over eleven (ESTIMATE, the design's twenty for a 21-ft cutter alone): the
    jolly boat ten (the sloop had a second cutter till T289). Trips for more are not built. The council offers twenty, thirty and
    forty up to what she carries, or all she carries if under twenty.
11. **The smart way is French colours** (the ruse of the period; no gun is fired under them). A battery takes no alarm
    at a ship under French colours until she is within three cables, so she can heave to a mile off the cove and send
    the party with the guard unalarmed and the row short. Measured over seeds 1 to 8 against par (the demo's way):
    the battery spiked 7 of 8 either way, and 26 men killed and wounded against 64. Seed by seed it is not always
    better, so the test proves it over seeds 5 to 8 (a play costs some thirteen seconds). Par is the demo's way.
12. **By night, destroying the guns is a real choice** (on define-captain-chart-design's word, 2026-12-17: "spike or
    destroy" is the raid's dilemma, so destroying should succeed in a third to a half of night raids that go unseen).
    The troops' clock runs from the alarm, as it did, and the alarm is what changed. By day, or against a guard
    already alarmed or one that saw the party coming, the village hears the assault, as before. By night, a guard
    surprised and rushed with the bayonet is heard by half the time (`HEARD_NIGHT`, ESTIMATE), and a repulse always.
    Unheard, the village learns of the raid from the work itself: halfway through destroying (`WORK_HEARD`, the
    carriages burning and the first gun burst), so the troops come up some two minutes after the magazine is blown,
    while the party goes down. A party that only spikes, unheard, comes off with no troops after it. The sources
    agree: Fort Dunkirk (1803) was surprised by night and its carriages destroyed and magazines blown, and Cochrane's
    night raid on Languedoc (1808) blew up its guns and magazine before the cavalry came at daybreak
    (`docs/references/particular-service.md`). Measured by `rollRaid` over 2,000 seeds at the cove by night, thirty
    men under the first lieutenant against twenty-two: unseen 0.87 of the time; of those, the guns destroyed in 0.44;
    on average 5.4 men killed and wounded when destroying, against 2.6 when spiking. From the strand, eight minutes from
    the village, the troops are still always up first.

13. **The coast's signal posts are on in the raid's levels** (the user's decision, 2026-12-17, 18:50: realism first,
    no tuning toward even odds; by day close under French colours, or go by night). A battery's commander takes the
    alarm when it has come along the coast to his district's signal post (`alarmReached`, T88's `alarm.ts`), as
    "coast", and mans his guns; one battery of Erquy alarmed by what it sees alarms them all. Measured by day over
    seeds 1 to 8 (`test/cli/raid-demo.test.ts`'s plays):
    - the old par, English colours, hove to two miles off and the gun on the point engaged to draw their fire while
      the party climbs: spiked 4 of 8, 87 men killed and wounded; the cape's guard took the alarm from the coast
      every time, and four assaults were beaten back;
    - par now, French colours, hove to outside two miles, no gun fired: spiked 5 of 8, 45 lost;
    - the smart way, French colours, hove to a mile off the cove: spiked 7 of 8, 26 lost, as before.
    - at T141, both at anchor (T178: hove to at six points she is on the drying bank before the party is back), seeds 1
      to 8: par spiked 6 of 8, 32 lost; the smart way 7 of 8, 11 lost;
    So by day without the ruse the raid fails half the time and costs twice the men. The orders say so in Smith's
    voice: "The enemy keeps a good lookout from the heights, and the signal post on the cape will pass the alarm to
    every battery of Erquy." The day demo is now par under French colours, at seed 2 (seed 1's party is seen on the
    climb and beaten back).
14. **The party still goes in one boat, which carries for two** (2026-12-18, under the overnight rule: the
    recommendation taken, the question sent to define-captain-chart-design). The launch is a real boat now (the
    user's decision of 2026-12-17, T75 A8b, landed by the anchoring session). The raid's own boat still stands for
    the cutter and the launch together: whichever of the two is sent carries forty (`boatCarries`). Before this,
    naming the launch gave the party only her own 22 places. The landing in two boats, the first cutter with twenty
    and the launch with twenty to twenty-five, each on its own errand, is the better design and a later piece. It
    changes the boats' landing duties and the raid's timing, and par would be measured again.
15. **The raid from the career is the career's day** (J6, the agent's UAT of mission 2, finding 4; passed on by
    define-captain-chart-design, 2026-12-18; the hand-over agreed with ce, who keeps the week's side). Played from
    the week's morning, the raid was the level's own day: HMS *Albatross*, 29 November, Smith's convoy orders, a
    west-north-west wind at force 4 against the morning's westerly, and a seed of its own. Now `raidOptionsFor(c)`
    gives it the career's:
    - the ship's name, and the week's day for the date (`dayEpoch`);
    - d'Auvergne's orders, without the convoy, and the letter at the end addressed to him;
    - the day's wind, its force taken as knots by `forceToKnots`, and the sea it raises (`probableWaveHeight`);
    - Erquy roused, its batteries alarmed from the start, when the week's attention there stands at least half way
      from the ordinary watch to the most (`ROUSED_AT`, 0.5, an ESTIMATE: ce had no figure of its own);
    - a seed from the week's own seed, the day and the level's name (`careerDaySeed`), so the day played again is
      the same night. `--seed` in the career's harness still overrides it.

    The options are kept in the command log's header (`raid`), so a replay is the same day. Away from the career
    the level keeps its own day, on which par and the demos are measured.
16. **Who was lost** (J6, finding 3: "a party lost ashore changes nothing"; the shape agreed with ce, who makes the
    week and the career act on it). The raid's result carries `lost`: the officers by role, and by name where the
    level has its people, each killed, wounded or taken; the marines and the seamen each killed, wounded and taken.
    Taken is kept apart from killed: prisoners may be exchanged.
    - Each man who falls (in the assault, under the troops' fire, in the magazine's blast) is drawn as he falls,
      the leader, a marine or a seaman, by share of those still standing. An officer leading is twice as likely to
      be hit as a man beside him (`OFFICER_EXPOSURE`, an ESTIMATE: officers fell out of all proportion to their
      numbers, in front and in plain sight).
    - The sergeant leading is one of the marines; a lieutenant, one of the seamen.
    - The killed are those of the fallen with the lowest of a second draw each, as many as the raid's killed share
      makes them, so the parts add up to the totals as before; the rest are wounded, or taken if the party was lost.
    - Those still ashore when the party is lost, or the level left, are taken, the leader among them.
    - The draws come from the raid's own dice for its losses (`world.umpires["raid:losses"]`), so no beat's draw
      moves.

## Questions for the user (for the interview)

The eight above, and:
- Should the first lieutenant be allowed to lead the party, taking him from the ship? (Built: yes, with the guns
  worked worse while he is away.)
- Should a battery left standing fire on the boats at the pickup in phase 5? (Assumed yes.)
