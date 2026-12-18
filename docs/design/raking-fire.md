# Raking fire: where a ball enters, how far it sweeps, and what each shot does

Status: **approved** (2026-12-08): the user took the recommendation on each of the three questions
at the end, and added the danger of a cut stay to the mast it stays (R4) and, for the roadmap,
emergency stays and the wreck of a fallen mast. It amends the umpires' rulings (`gunnery.md`,
D8, `src/orders/rulings.ts`), where a shot strikes (`src/ballistics/strike.ts`) and the opposing
captain's routines (`the-opposing-captain.md`, `src/orders/routines.ts`). Steps R1 to R7.

## Why

The user asked whether the damage model makes raking fire, from ahead or astern, worse than fire
into the side. The way to lose a fight quickly should be to fall into irons with the enemy close
astern and take her broadside, perhaps of grape, through the stern. The user's requests and
answers (2026-12-08):

1. **Harm by angle.** A ball that goes through should do harm on a continuous scale with the angle
   it came in at. The scale runs from the side shot's figure (2.5 men) when it comes from abeam to
   the raking figure (7.5) when it comes along her length, from ahead or astern.
2. **A slanting ball penetrates less.** Physics and the record say a ball that strikes at a slant
   has less penetrating force, and is more likely to glance off the planks. A shot from ahead
   should go through less often, since the bow is massively built and rounded. When it does go
   through, it is all the more devastating for crossing her whole length.
3. **Sweeping a deck needs a level shot.** Any shot sweeping the gun deck or the quarterdeck is
   devastating when its line runs along that deck, above all from ahead or astern. A shot fired
   upward into a deck from below crosses it at a slant and does not sweep it.
4. **Raking should dismount guns.**
5. **Her captain should load grape** when it is the right shot.
6. **Masts: rare but possible.** Round shot should be able to wound and bring down masts. The game
   will measure whether masts fall too quickly.
7. **Each shot by its purpose.** Chain should do much less to masts than round shot, and much more
   to rigging and sails. Grape should do almost nothing to masts. It should do more to rigging than
   round shot does, but much less than chain, and very little to sails.
8. **On the roadmap, not now:** round and grape, and double shot, as loadouts; whether
   overcharging guns was a tactic (researched below); the first lieutenant proposing loadouts; chain
   shot's work on sails; repairs to sails in action.

## What the game does now

Measured over six coded sham fights (seeds 1 to 6, both ships coded, `engageOrders` for the
Apollo), and read from the code:

- **A raking ball is a flat multiple, not a path.** A ball rakes her if it enters at the bow or
  stern within 25 degrees of her centre line (`strike.ts`). A ball through the stern always counts
  as raking. The umpire then draws the men put out of action from a Poisson distribution on his own
  random stream: on average 7.5 for a raking ball, against 2.5 through the side. The men are spread
  evenly over every gun crew on that deck. A ball through the side puts its men out among the crews
  nearest the hole. A ball at 26 degrees counts as a side shot. The ball stops where it enters.
- **The hull is a box** for where a shot strikes: a flat bow, flat sides and a flat stern. So a
  ball from dead ahead meets the bow square on, as if it were a transom. The game already has a
  truer plan of the hull at the waterline, with a rounded bow and a transom stern
  (`src/ship/outline.ts`). Only the collisions and the god view use it.
- **Penetration.** How deep a ball goes into oak is set by its diameter and its speed when it
  strikes. Against that, the oak's thickness is divided by the cosine of the angle from square on,
  up to 75 degrees. Nothing glances off. A ball that does not go through lodges and does nothing.
  The oak is 0.42 m in the side, 0.12 m in the bulwarks above the upper deck, 0.10 m at the stern
  and 0.10 m in a deck. The bow is taken as side-thick.
- **A raking ball never dismounts a gun.** Only a ball through the side can, with a 35% chance of
  dismounting a gun whose port is within 1.5 m of the hole.
- **The wheel:** a ball through the stern, or through the quarterdeck bulwark aft, has a 15% chance
  of shooting it away.
- **Masts are struck often.** Each mast is a box 0.7 m square from the rail to its highest sail. A
  ball through one takes its diameter over 0.6 m from the section's strength: 19% for a
  12-pounder's ball, 22% for an 18-pounder's. Wounds add up, and a wounded section carries away
  under its sails (`src/sailing/rig-loads.ts`). No single round shot can fell a lower mast. Over the
  six fights each ship took between 0 and 11 strikes on her masts. The Apollo's mainmast came down
  in 2 of the 6, seeds 3 and 4, both days when a careful *Circe* aimed at her rigging. Every section
  is the same 0.7 m, so a topgallant mast is as easy to hit and as hard to cut as a lower mast. In
  truth it is a third as thick. A ball stops where it enters the hull, and the masts are boxes only
  above the rail, so no raking ball can strike a mast.
- **Each shot kind's harm.** The figures are for each ball that strikes. Grape is nine balls and
  canister about two dozen, so their whole round counts many times:
  - Mast: every kind wounds by its diameter over 0.6 m. Grape and canister wound at a fifth of
    that. Chain and bar wound as round shot does.
  - Sail holes, as a share of the sail's canvas: round 3%, double 6%, bar and chain 10%; grape 1%
    and canister 0.5% for each ball. So a whole round of grape through a sail makes up to 9% holes,
    nearly what chain makes.
  - A brace or sheet cut, drawn only for a shot through a sail: round 10%, double 15%, bar and
    chain 35%; grape 5% and canister 3% for each ball. So a whole round of grape cuts with about a
    37% chance, more than chain.
- **Raking is rare in coded play.** In the six fights the Apollo was raked by two balls and the
  *Circe* by none. This work matters most for a player caught in irons, or one who crosses her bow
  carelessly. It hardly moves par.
- **Her captain fires only round shot.** He chooses his aim, at her hull if he is eager and at her
  rigging if he is careful (`routines.ts`). He never changes the shot.
- **The loads in the game:** round, double, bar, chain, grape and canister, all ordered by the
  player (`load with chain`, `double shot your guns`). Double shot is already there: two balls at
  0.54 of the speed, about half the range. Every long gun fires a full charge, a third of the
  shot's weight; there is no reduced charge. Chain and bar carry about four fifths of round shot's
  range. A sail shot away stays useless until the rulings are lifted at the retreat.

## What the period says

From Sir Howard Douglas, *A Treatise on Naval Gunnery* (5th edition, 1860; Internet Archive,
`atreatiseonnava00douggoog`), the source the game's flight model already follows:

- **The bow is the hardest place to get through.** "In all oblique and raking fire, single shot and
  heavy charges, from all natures of ordnance, are required, particularly in raking a ship by the
  head, in order to break through the great masses of timber at her bow, and penetrate into and
  throughout the interior." The stern needs no such force.
- **Slanting fire needs full charges.** Heavier guns may use a quarter of the shot's weight in
  powder in direct broadside fire, "but in no case for raking or diagonal fire". Full charges are
  required "in firing obliquely, or at great distances".
- **Splinters and speed.** Some held that "the greatest ravages … [come] when the striking velocity
  is just sufficient to penetrate". Douglas warns not to carry that too far, "because … there would
  be no perforation at all in the event of the enemy being struck obliquely". So a slower ball was
  thought to throw more splinters, but to fail at a slant.
- **Glancing.** Douglas gives a shot glancing off iron plate struck at 25 degrees or less from its
  surface. He gives no angle for oak. Oak takes a ball's bite better than iron, so it glances at a
  shallower angle. The plan's figure (decision 2) is an ESTIMATE.
- **Overcharging was not a tactic.** Beyond a third of the shot's weight "the recoil is increased in
  a much higher ratio than the initial velocity", and "the advantage gained by using a charge
  greater than one-third of the weight of the shot is unimportant, and does not compensate for the
  inconvenient recoil". The period's overloading was of shot, not powder: "Seamen are prone to
  overload their guns with shot in close action". Guns burst under it: old 24-pounders bored up to
  a larger size burst double-shotted with 11 lb of powder, having stood 18 lb with a single shot.
  The "double charges" of carronades were two projectiles, not two charges of powder. I found no
  source for more powder than the service charge being used as a tactic.
- **Double shot.** "It is, in general, only in direct broadside action at close quarters that
  double-shotting should be applied." It sacrificed penetration: actions "might have terminated
  differently had the projectiles, which only stuck in the side, gone" through. Balls "for at least
  fifteen double-shotted rounds" were to be kept on deck, so the first broadsides were commonly
  double-shotted.
- **Round and grape** "range well together at a target, but they should not be used at a greater
  distance than 150 yards, on account of their dispersion".
- **Heel and grape.** "In fighting to leeward of an enemy, the inclination of his ship will expose
  its deck so much to the effects of grape or case shot". Fighting to windward, her weather side
  heels up and shows her bottom to round shot. The game models the second already (`strike.ts`).
  The first is the deck face of her hull, which the new plan of her hull keeps.

## What changes, in brief

- **R1. Where a ball enters, and whether it goes through.** The shot strikes her plan, not a box:
  the rounded bow and the transom stern of `outline.ts`, raised to her rail. The slant is measured
  against the true face where the ball struck. The bow gets its own thickness for its masses of
  timber. A ball striking at a shallower angle to the face than the glancing angle glances off and
  does no harm inside her. So a ball from ahead mostly meets the bow's rounded shoulders at a slant,
  through thick timber, and seldom goes in. One from astern meets the flat, thin transom square on,
  and nearly always goes in.
- **R2. How far it sweeps, and the harm by that.** A ball that goes through has a sweep: the length
  of its line inside her, level with the deck it entered on. The sweep is cut short where the ball
  rises or falls out of the band of the deck where men stand, about 2 m high. That happens when the
  ball's line slants relative to her deck: fired upward from a lower ship, falling at long range, or
  with her heel. The men put out of action are the side shot's figure times the sweep over her
  beam, held between 1 and 3 times. For round shot that is 2.5 to 7.5. It rises continuously with
  the angle and applies to every kind of shot: a grape ball's 0.4 men scale the same way. The men
  are put out among the crews whose guns lie along the sweep, not the whole deck.
- **R3. Guns dismounted along the sweep.** Every gun whose carriage lies in the sweep may be
  dismounted, one after another, and the ball may stop at one. A side shot keeps today's chance at
  its own port.
- **R4. Masts, rigging and each shot's purpose.** A raking sweep can wound the lower masts that
  stand in it. Above the rail each section of a mast gets its own thickness. The rigging becomes a
  target of its own, not only what a shot through a sail may cut. Each kind of shot gets one table
  of what it does to masts, rigging and sails, by its whole round.
- **R5. Her choice of shot.** Grape inside a cable and a half, round beyond it, and round whenever
  she rakes, as Douglas says. A careful captain firing at the rigging loads chain within its reach.
- **R6. The words, the god view and the guide.**
- **R7. The roadmap and the record:** the loadouts, and repairs to sails in action.

## The model

### R1: where a ball enters, and whether it goes through

- **Her shape.** The hull for strikes is her waterline plan (`hullOutline`) carried straight up
  from her keel to her rail. Where the ball meets an edge of the plan, that edge's outward normal
  is the face's normal. Her deck stays flat on top. So a ball's slant is the angle between its line
  and the true face: square on to her side abeam, glancing on the bow's shoulders, square on to the
  transom.
- **Thickness.** A new figure for the bow below the upper deck (ESTIMATE: 0.60 m, for the stem, the
  apron, the knightheads and the hawse timbers), and 0.42 m for the side. The stern stays at
  0.10 m and the bulwarks at 0.12 m. Each stays a figure of the class, like her other scantlings.
- **Glancing.** A ball whose angle to the face is shallower than `GLANCE` glances off (ESTIMATE:
  20 degrees, against Douglas's 25 for iron; decision 2). Otherwise the oak it must pass is the
  thickness over the cosine of its angle from square on, as now, and it goes through if its
  penetration is greater. A glancing ball strikes nothing more. It is ruled "glanced off" in the
  log, beside "lodged".

### R2: the sweep, and the harm by it

- **The line inside her.** From where the ball enters, its line runs on in her frame: forward,
  across and up. That takes in her heel and pitch, and the ball's own climb or fall. The sweep is
  the length of that line inside her plan, until it leaves by another face.
- **The deck's band.** The men on a deck stand in the 2 m above it (ESTIMATE). The sweep counts
  only while the ball is in that band. A ball entering 1 m above the deck with a slope of one in
  ten leaves the band after 10 m. So a gun fired upward into a deck from close below crosses it at
  a slant and sweeps little of it. A ball running level along the deck sweeps all of it.
- **How often the slope matters.** At the ranges ships fought at it is small. A gun 2 m lower than
  the deck it fires into, at 200 m, slopes about one in a hundred, so the sweep is barely cut. The
  slope matters alongside, within about a cable, against a taller ship, and with her heel or pitch.
  The measure in R2's tests will show how much.
- **The harm.** Men put out = the shot's side figure × (sweep ÷ her beam), held between 1 and 3
  times the side figure. For round shot that is 2.5 men from abeam, 3.5 at 45 degrees and 7.5
  along her length (decision 1). Grape and canister balls each scale the same way from their own
  figure. The draw stays a Poisson distribution on the umpire's stream.
- **Whom it strikes.** The men are put out among the groups whose places lie along the sweep: the
  crews of the guns it passes, and the officers and marines if it crosses the quarterdeck aft. That
  replaces the even spread over the whole deck for a raking ball, and the nearest crews for a side
  shot.
- **"Raking"** stays a word for the umpire's report and the officers' warning, for a ball within
  25 degrees of her length. It no longer changes any figure.

### R3: guns dismounted along the sweep

- A gun's carriage lies in the sweep if the ball's line passes within about a metre of it (ESTIMATE:
  half a carriage's breadth and half a ball's). Each such gun, in order along the sweep, is
  dismounted with a chance (ESTIMATE: 35%, today's figure for a side shot). A ball that dismounts a
  gun stops there half the time (ESTIMATE), or goes on with half its speed.
- A side shot crosses the gun at its own port, or the one beside it, much as today. A raking ball
  along one side's guns can dismount several, one after another.
- Grape and canister dismount nothing, as now.

### R4: masts, rigging and each shot's purpose

- **Lower masts in the sweep.** A sweep that passes within half a mast's breadth of a lower mast
  wounds it, as above the rail. A round shot may stop there.
- **Sections by their thickness.** Each section's box and the wound it takes use its own diameter
  (ESTIMATES from Steel's rule, about an inch of diameter for each yard of length, worked out from
  the class's own section heights): about 0.7 m for a frigate's lower mast, 0.45 m for a topmast and
  0.25 m for a topgallant mast. A topgallant mast becomes harder to hit and easier to cut. A lower
  mast still comes down only from wounds added up, or from the press of sail on a wounded mast.
- **The rigging as a target.** Today a brace or sheet can be cut only by a shot through a sail. So
  with the sails taken in for fighting, chain could cut nothing. Each mast gets a rigging box: the
  shrouds and stays, as broad as the channels and the full height of the mast. A shot through it
  draws for a cut whether or not it holes a sail.
- **What a cut does.** A cut is drawn among what the rigging box holds: the braces and sheets of
  its sails, as now, and the mast's own stays and shrouds (ESTIMATE: one cut in three is a stay or
  shroud). A brace or sheet cut fouls its trim group, as now. A stay or shroud cut weakens the mast
  it holds up: each of that mast's sections carries half its strength against the load of its sails
  (ESTIMATE) until the boatswain's mates have knotted it, which takes five minutes (ESTIMATE; a
  brace takes three). So a mast under a press of sail with its stay shot away is in real danger of
  carrying away, by the rig-loads model that already brings down a wounded mast. Under fighting
  sail it is not. The knotting joins the repairs already queued (`repairs` in `rulings.ts`). The
  umpire says "Our mainstay ruled cut, sir." Proper emergency stays, and the officers' judgement to
  take sail off a mast whose stay is gone, wait for milestone 2 (below).
- **One table for each kind of shot, by its whole round** (ESTIMATES). When a round of grape or
  canister strikes in part, the figure is shared among the balls that strike:
  - **Round:** mast wound 1 (its diameter over the section's); rigging cut 10%; sail holes 3%.
  - **Double:** each ball as round.
  - **Bar:** mast wound 0.4; rigging cut 30%; sail holes 10%.
  - **Chain:** mast wound 0.25; rigging cut 45%; sail holes 12%.
  - **Grape:** mast wound 0.02 for the whole round; rigging cut 18%; sail holes 1%.
  - **Canister:** mast wound 0.01; rigging cut 10%; sail holes 0.5%.

  So chain does a quarter of round shot's work on a mast, and four times its work on rigging and
  sails. Grape barely scratches a mast. It cuts rigging nearly twice as often as round shot, but
  much less than chain, and hardly holes a sail.
- **The measure, before and after:** strikes on masts, masts lost, braces and sheets cut and sails
  shot away, over the eight coded match seeds with each aim. If masts still come down in more than
  one hull-aimed fight in eight, the plan halves the wound a ball makes (the user, 2026-12-08:
  "we can see if the masts fall too quickly").

### R5: her choice of shot

A coded rule in her routines, beside the aim (`routines.ts`), under whatever plan is in force:

- **Raking, or about to rake:** round shot, whatever the range, for penetration (Douglas).
- **Otherwise inside 1.5 cables** (`CLOSE` in `tactics.ts`): grape.
- **Otherwise beyond it:** round; or chain, for a careful captain aiming at the rigging, within
  chain's reach (ESTIMATE: 4 cables).
- **Each change is given through the order system** (`loadWith(world, shot, side, v)`), and takes
  effect as each gun is next loaded. A loaded gun keeps its shot, as for the player.
- **Jev and Claude, as her captain, choose the plan; the routine chooses the shot,** as it chooses
  the aim. So no paid re-record is needed.

## Work breakdown (test-first)

Each step is a red test first, then the code, then `./scripts/test.sh check`, then a landing. Every
step changes the sham fight, so `golden check` is expected to differ in the sham fight only. Each
landing that changes the fight rewrites the coded matches (`match.ts --write`) and regenerates the
captain's corpus if her decisions changed.

- **R1. Her shape, the bow's timbers, glancing.** Tests:
  - A ball from dead ahead into the bow's shoulder strikes at a slant. One from dead astern meets
    the transom square on.
  - Over a fixed spread of lines at fighting range, far fewer balls go through from ahead than
    from astern.
  - A ball at 15 degrees to the face glances off; at 30 degrees it is ruled by thickness.
  - A ball abeam is ruled as today.
- **R2. The sweep and the harm.** Tests:
  - A level ball from dead astern sweeps the length of her gun deck: about 7.5 men on average over
    many draws.
  - A ball abeam: 2.5. At 45 degrees: about 3.5.
  - The same ball from dead astern, sloping one in five (fired up from close below), sweeps a
    fraction of the deck.
  - A grape ball from astern scales its 0.4 the same way.
  - The crews struck are those along the sweep.
- **R3. Guns along the sweep.** Tests:
  - A ball from astern along the starboard guns can dismount two of them in one draw.
  - Over a fixed set of side shots the dismount rate stays about 35%.
  - Grape dismounts none.
- **R4. Masts and rigging.** Tests:
  - A topgallant section is cut by fewer balls than a lower mast.
  - A raking ball can wound the mizzen.
  - A shot through the shrouds with no sail set can cut a brace.
  - A cut mainstay halves the mainmast's strength until it is knotted. Under all plain sail in a
    fresh breeze the mast carries away; under fighting sail it stands.
  - Chain wounds a mast a quarter as much as round shot. A round of grape wounds it by almost
    nothing, and cuts rigging less often than chain but more often than round.
  - Then the measure over the eight seeds, both aims, before and after, written into "As built".
- **R5. Her shot.** Tests:
  - Inside a cable and a half, not raking, she orders grape; outside it, round.
  - Raking at a cable, round.
  - A careful captain aiming at the rigging, within 4 cables, orders chain.
  - Her next loading takes the new shot.
- **R6. The words, the god view and the guide.**
  - The umpire's report says what a rake did: "Two shot raked her from aft: four guns dismounted
    along her deck, sir". A ball that glanced off is counted as one.
  - The god view's frame carries each ruled ball's sweep inside her, and the page draws it on the
    hull: the line, where it entered and what it struck. A unit test covers the geometry; the
    browser smoke test checks that it draws.
  - `docs/player/gunnery.md` and the help say how raking, glancing and each shot work now.
- **R7. The roadmap and the record.** The roadmap's loadouts and sail repairs (below, already
  written); the decision log; the handoff entry; "As built" here.

## The roadmap (written 2026-12-08)

Two items, both in `roadmap.md`:

- **Loadouts and charges** (milestone 2, step 6, gunnery):
  - Round and grape, at no more than 150 yards.
  - Double shot as the period used it: at close quarters in direct broadside fire only, with less
    penetration, and the first broadsides double-shotted.
  - Triple shot with small charges.
  - Reduced charges (a quarter of the shot's weight, for heavier guns, never for raking): less
    recoil, and a slower ball thought to throw more splinters.
  - The burst gun as the price of overloading with shot.
  - The first lieutenant proposing a loadout, as options for the captain.
  - Overcharging with powder is left out, for the reasons above.
- **Repairs to sails and rigging in action, and the wreck of a fallen mast** (milestone 2, step 7,
  damage), brought forward from "Sails and canvas":
  - the sailmaker's crew patching holes, and a split sail sent down and a spare bent in its place;
  - the yards slung and the rigging stoppered before action;
  - emergency stays: a preventer stay or a hawser set up in place of a stay shot away, and the
    officers taking sail off a mast whose stays are cut (the user, 2026-12-08);
  - a fallen mast and its sails dragging alongside or ahead: drag, a turning moment and a slowed
    ship, guns on that side masked, the wreck fouling her way and the work on deck, the danger of
    it holing her; and the hands cutting it away, with axes, at the shrouds, which takes time and
    men (the user, 2026-12-08). Today a lost section simply vanishes.

  These matter once her captain fires chain at our rigging (R5).

## Questions for the user (answered 2026-12-08: the recommendation on each)

1. **The shape of the harm between abeam and along her length.** The plan scales it by the sweep,
   the length of deck the ball crosses. That gives 2.5 men abeam, 3.5 at 45 degrees, 5 at about
   60 degrees, and 7.5 only within about 20 degrees of her length. The alternative is to scale it
   evenly with the angle: 2.5 abeam, 5 at 45 degrees, 7.5 along her length. Recommended: the sweep.
   It is what "the long way down the ship" means. It also gives the slope's limit (point 3 above)
   for nothing, because a sloping ball's sweep is short.
2. **The glancing angle.** Douglas gives 25 degrees for iron and nothing for oak. Recommended:
   20 degrees for oak, an ESTIMATE, to be seen in play.
3. **The rigging as a target of its own (R4).** Recommended, yes. Without it chain cuts nothing
   once the sails are taken in for fighting, which is when it is fired.

## Decided here (the user, 2026-12-18)

The user's UAT asked for the officers to warn of a poor match of shot and aim. The strike model contradicted
two of the warnings, and the user decided each, passed on by define-captain-chart-design:

1. **Chain and bar in the hull are historical.** They were two half-balls joined, and poor at piercing. In the
   hull they are ruled as half-weight balls with half the round ball's diameter for penetration
   (`strikingDiameter` in `src/orders/rulings.ts`). Penetration goes with the diameter, so they pierce a side
   only very close, near the muzzle's speed. The first lieutenant's "Chain will do little to her hull, sir:
   round shot would serve" is then true. Their work aloft (SHOT_WORK) is unchanged. The sham fight's par over
   seeds 1 to 8 did not move (a mean of 50.5 minutes, the same time at every seed); only seed 4's men put out
   changed, 14 to 10, where chain had struck a hull.
2. **Grape aloft keeps its rigging cut** (0.18 a round, more than round shot's 0.10): no balance change there.
   The user asked instead that grape and canister laid at the rigging, close in, hit the men in the tops:
   "grape is probably very dangerous for topmen, which are prime seamen". Built (`topmenOut` in rulings.ts): a
   round of grape or canister through her rigging, sails or masts puts out 0.8 men aloft on average within a
   cable and a half, falling to none at four cables. They are counted among her sail trimmers, as the quarter
   bill has them, so her sails are worked slower and they are among her killed and wounded. A single ball aloft
   cuts and puts out no one. Only the men stationed aloft can be put out there, five to each mast (`menAloft`),
   so once her tops are cleared grape aloft finds no one. Without that cap the first command's demo at seed 1 lost
   the sloop, 32 of her 73 men lost "aloft", as if every sail trimmer stood in the tops. With it the demo wins, 10
   of 39 aloft. The share of men aloft and their exposure are ESTIMATES: no figure was found. The
   rule is the same for every ship, so the *Circe*'s grape and the escorts' reach our tops too. In the sham fight
   both sides lay grape at the decks, so few pellets go aloft. Over seeds 1 to 8 only seed 5 had men put out
   aloft (5 of ours, 3 of the *Circe*'s), and its par moved from 67.4 to 70.7 minutes. The mean par is 50.9
   minutes, from 50.5.

## As built (2026-12-08)

R1 to R7 are built and landed, each with its tests first. Where the code lives is in the raking-fire
entry of `handoff.md`; what was decided while building is in `decisions.md` ("raking fire as
built"). How each step came out, and what differs from the plan:

- **R1.** As planned. The bow's oak is 0.60 m on the Apollo and 0.54 m on the *Circe*, half
  as much again as the side,, and the slant thickens it further. A ball meeting the face at
  less than 20 degrees is ruled "glanced", and the umpire says so. Not at the stern (the user,
  after R7): a ball into the transom goes in at any slant, and its 0.10 m is not thickened by the
  slant; only a ball too slow for it lodges.
- **R2.** As planned: the harm is the side figure times the sweep over her beam, held between 1
  and 3 times. The sweep is counted on the deck the ball came in at, within a band 2 m deep above
  it; on the spar deck only over the quarterdeck and forecastle, where men stand.
- **R3.** As planned. A ball can now cross the deck and dismount a gun on the far side.
- **R4.** In two parts. R4a measured each mast section by its own thickness and let a ball inside
  her strike the lower masts along its sweep. That made masts fall far too often (below), and the
  wound was halved and scaled by the power the ball has left. R4b made the rigging a target: a
  box about each mast for its shrouds and stays, through which a ball flies on. A cut there is a
  brace or sheet of that mast's sails or, one time in three, a stay. A cut stay leaves the mast at
  half strength for five minutes. The plan's test passes: under plain sail in a fresh breeze the
  mainmast carries away, and under topsails it stands. To make that happen, the canvas had to be
  judged against the spar whole. Judged against the weakened spar, every sail on it split at once
  and the bare mast was in no danger.
- **R5.** As planned, with one addition: a careful captain lays grape on her deck inside a cable
  and a half, as an eager one does, instead of at her rigging.
- **R6.** The umpire's words for a rake say where it came in: "I make it two shot in at the
  Circe's stern, raking her fore and aft, sir", and for ours "Two of her shot ruled raking us
  from astern, sir". The guns dismounted are named one by one, as before, not counted in that
  sentence. The god view draws each ball's sweep on the hull for ten seconds, deep red for a rake,
  and its panel counts rigging strikes. The browser smoke test passes; it checks that the page
  runs, not these lines in particular.
- **R7.** The roadmap was written with the plan. The coded matches and the captain's corpus are
  regenerated: the *Circe* is still beaten in all eight coded and all eight swapped fights, with
  the same losses on average as before within a man or two.

**Lower masts lost in coded sham fights** (the Apollo coded against the *Circe* coded, by seed):

- Before this work: 3 or 4 fights in 10 for each ship.
- After R4a, with the full wound: the *Circe* in 7 of 10.
- After the wound was halved and scaled by the power left: the *Circe* 1 in 20, the Apollo 3 in 20
  (mostly under the careful *Circe*'s rigging fire).
- After R4b: the *Circe* 0 in 10, the Apollo 2 in 10.
- After R5 (grape close in, chain at the rigging): neither, in 10. The fights ran a little longer:
  a mean of 52 minutes against 47 or 48.

**Found, and not mended.** The hull is a prism carried up to the waist's rail (3.7 m), so the raised
quarterdeck and forecastle above that height are never struck. The coded captains seldom rake
(once or twice in six fights), so this work matters most to a player who lets her cross his stern.

## Out of scope

- The bow and stern as curves above the waterline: the plan is carried straight up.
- Fire, explosions and the magazine.
- A ball that passes right through her and strikes a ship beyond.
- The loadouts above, until milestone 2.
