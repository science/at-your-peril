# Raking fire: the ball's path through her, guns dismounted along it, and her choice of shot

Status: **proposed** (2026-12-08), waiting on the user's go-ahead and the decisions at the end. It
amends the umpires' rulings (`gunnery.md`, D8, `src/orders/rulings.ts`) and the opposing captain's
routines (`the-opposing-captain.md`, `src/orders/routines.ts`). Steps R1 to R6.

## Why

The user asked whether the damage model treats raking fire, from ahead or astern, as worse than
fire into the side. The way to lose a fight quickly should be to fall into irons with the enemy
close astern and take her broadside, perhaps of grape, through the stern. The user asked for four
things:

1. A raking ball should dismount guns.
2. The *Circe* should load grape when it is the right shot.
3. Round shot should be able to wound and bring down masts: rarely, but really.
4. The ball's length of travel through her should be modelled. A ball along her length has far
   more deck to cross, and far more men, guns and masts in its way, than one across her beam.

The user also asked for chain shot, damage to sails and repairs to sails to go on the roadmap.

## What the game does now

Measured over six coded sham fights (seeds 1 to 6, both ships coded, `engageOrders` for the
Apollo), and read from the code:

- **A raking ball is a flat multiple, not a path.** A ball rakes her if it enters at the bow or
  stern within 25 degrees of her centre line (`src/ballistics/strike.ts`). A ball through the
  stern always counts as raking. The umpire then draws the men put out of action from a Poisson
  distribution: on average 7.5 for a raking ball, against 2.5 through the side. The men are spread
  evenly over every gun crew on that deck. A ball through the side puts its men out among the crews
  nearest the hole. The ball stops where it enters the hull. Nothing in the model follows it
  inside.
- **That multiple happens to be about right on average.** The Apollo is 41.5 m long on the
  waterline and 11.7 m broad, a ratio of 3.5. So 3 times the men for 3.5 times the path is close.
  But it is one figure for every raking line. A ball from right astern that runs the whole gun deck
  counts the same as one that enters the quarter at 24 degrees and leaves by the side a third of
  the way along. A ball at 26 degrees counts as an ordinary side shot.
- **A raking ball never dismounts a gun.** Only a ball through the side can, with a 35% chance of
  dismounting a gun whose port is within 1.5 m of the hole.
- **The stern is thin, the bow is not.** The oak is 0.10 m at the stern and 0.42 m in the side.
  The bow is taken as side-thick, which suits the period: the bow was the strongest part of the
  hull. The forecastle bulwark, the thin part forward, is 0.12 m.
- **The wheel:** a ball through the stern, or through the quarterdeck bulwark aft, has a 15%
  chance of shooting it away.
- **Grape counts no worse for raking.** Each grape ball through her puts out 0.4 men on average,
  raking or not. Raking only spreads them along the deck.
- **Masts are already struck, and often.** Each mast is a box 0.7 m square from the rail to its
  highest sail. A ball through one takes away its diameter over 0.6 m of the section's strength:
  19% for a 12-pounder's ball, 22% for an 18-pounder's. Wounds add up, and a wounded section
  carries away under the load of its sails, through the rig-loads model
  (`src/sailing/rig-loads.ts`). No single round shot can fell a lower mast. Over the six fights
  each ship took between 0 and 11 strikes on her masts. The Apollo's mainmast came down in 2 of the
  6, seeds 3 and 4, both days when a careful *Circe* aimed at her rigging. Every section is the
  same 0.7 m thick, so a topgallant mast is as hard to hit and as hard to cut as a lower mast. In
  truth it is a third as thick.
- **A raking ball cannot strike a mast.** A ball stops where it enters the hull, and the masts are
  boxes only above the rail. So the lower masts, which stand in a line down the middle of the deck,
  are never in a raking ball's way.
- **Raking is rare in coded play.** In the six fights the Apollo was raked by two balls and the
  *Circe* by none. The change matters most for a player who gets caught in irons or crosses her
  bow carelessly. It hardly moves par.
- **Her captain fires only round shot.** He chooses his aim, at her hull if eager and at her
  rigging if careful (`routines.ts`). He never changes the shot.
- **Chain and bar shot already exist,** for the player: `load with chain`. They make three times a
  round shot's holes in a sail and are three and a half times as likely to cut a brace or sheet.
  They fly about four fifths of a round shot's range. Sails are holed, and shot away at 35% holes.
  A sail shot away stays useless until the rulings are lifted at the retreat. Nothing in the game
  bends a new sail in its place. That is already on the roadmap ("Sails and canvas", postponed by
  the user on 2026-12-05). R6 brings it forward.

## What changes, in brief

- **The ball goes on inside her (R1).** A ball that pierces her side, bow, stern or bulwark keeps
  its line inside the hull, on the deck it entered. It goes on until it leaves by another face, is
  stopped by something it strikes, or runs out of speed. Along that path it meets the things on
  that deck, each where it really stands: the guns and their crews, the lower masts, the capstan,
  the wheel, and the officers and marines on the quarterdeck. The men put out of action are those
  in its path, plus splinters from each piece of oak or iron it smashes. That replaces the flat
  2.5 and 7.5. A raking ball does more harm because its path is longer and crowded, not because a
  rule says so.
- **Guns dismounted along the path (R2).** A gun whose carriage lies in the ball's path may be
  dismounted, and the ball may stop there. A ball through the side meets the gun at its own port
  or the gun beside it, as now. A ball down her length may meet several.
- **Masts in the path, and masts by their real thickness (R3).** The lower masts become part of
  the deck the ball crosses. Above the rail each mast section gets its own thickness, tapering
  from the lower mast to the topgallant.
- **Her choice of shot (R4).** Her captain loads grape inside a cable and a half, and round
  beyond. A careful captain firing at the rigging loads chain within chain shot's reach. The new
  shot takes effect at the guns' next loading, as it does for the player.
- **The words and the god view (R5).** The umpire says what a rake did: "Two shot raked her
  from aft: four guns dismounted along her deck, sir." In the god view, a ball's path inside her
  is drawn on the hull outline, with what it struck.
- **The roadmap (R6):** chain shot's damage to sails, and repairs to sails in action.

## The model

### The deck the ball crosses (R1)

Each deck is laid out in her own frame, metres forward of midships and to starboard. All the
figures are ESTIMATES, written into the class like her scantlings, until period plans are read:

- **The decks' extent.** The upper deck runs her length. The quarterdeck and forecastle cover only
  her after and fore parts, worked out from the guns on them. Between them is the waist, open above
  the upper deck. A ball at quarterdeck height from astern crosses the quarterdeck, flies over the
  waist and strikes the forecastle bulkhead.
- **The guns.** Each carriage is a box about 1.8 m by 0.9 m, inboard of its port. A gun run out
  sits further outboard than one run in.
- **The crews.** Each gun pair's crew stands at the guns of the side engaged: the side cast loose
  and run out, or midships if neither is. They fill an area about 3 m long and 3 m inboard of the
  carriage. Their numbers are the quarter bill's, less the men already out. The sail trimmers, the
  powder boys and the officers have their own areas: the quarterdeck for the officers and marines,
  the gangways for the trimmers.
- **The fixtures.** The lower masts (0.7 m round), the capstans, the pumps and the wheel, each at
  its place along the centre line.

### What one ball does on its path

- **Speed.** A ball loses speed for each thing it pierces, in proportion to how much of its
  penetration that thing used up: oak, a gun carriage or a mast. When nothing is left, it stops.
  Piercing the stern's 0.10 m takes little speed. Piercing the side's 0.42 m takes most of a
  long-range ball's speed, so it stops a few metres in, which is the period's experience.
- **Men struck by the ball itself.** For each crowded area the path crosses, the expected number of
  men struck is the area's men per square metre, times the path's length in it, times a band about
  0.6 m wide (a man's breadth plus the ball's). The count is drawn from a Poisson distribution on
  the umpire's own random stream, as now.
- **Splinters.** Each piercing throws splinters among the men near it: at the hole in her side,
  and again at each gun, mast or bulkhead the ball smashes. The figure for each is set so that a
  ball through the side, on average over the sham fight's lines of fire, still puts about 2.5 men
  out (decision 1).
- **Grape.** Each grape ball follows its own line inside her as round shot does. Grape is small and
  mostly stops in the first thing it hits. So through the side it does what it does now, and
  through the stern it sweeps the quarterdeck or the gun deck. That gives grape its real raking
  effect without a rule of its own.
- **Raking** stays a word, for the umpire's report and the officers' warning ("she's raking us").
  It no longer changes any figure.

### Guns dismounted (R2)

A carriage in the path is struck. A ball with speed left dismounts it with a chance set by its
weight (ESTIMATE: 60% for a 12-pounder ball or larger). It then stops, or deflects and goes on with
half its speed. A ball through the side may dismount the gun at its own port, or the gun beside it.
That rate is set to stay close to today's 35% (decision 1). A raking ball can dismount several
guns, one after another down the deck. Grape and canister dismount nothing, as now.

### Masts (R3)

- **Inside her:** a ball on the path that meets a lower mast wounds it, by its diameter over the
  mast's diameter. It may stop there.
- **Above the rail:** each section's box takes its own diameter, the same diameter that its wound
  is measured against. The ESTIMATES come from the rule in Steel's *Elements of Mastmaking* (about
  an inch of diameter for each yard of length), worked out from the class's own section heights:
  roughly 0.7 m for a frigate's lower mast, 0.45 m for a topmast and 0.25 m for a topgallant mast.
  A topgallant mast becomes harder to hit and easier to cut. A lower mast stays as it is: it can
  only be brought down by wounds added up, or by the press of sail on a wounded mast.
- **The measure, before and after:** strikes on masts per fight, and masts lost, over the eight
  coded match seeds with each aim. Decision 2 sets the target.

### Her choice of shot (R4)

A coded rule in her routines, beside the aim (`routines.ts`). It applies to whatever plan is in
force:

- **Inside 1.5 cables** (`CLOSE` in `tactics.ts`, "the carronades and grape tell"), grape.
- **Beyond it, round,** or chain for a careful captain aiming at the rigging, once she is within
  chain's reach.
- **Each change is given through the order system** (`loadWith(world, shot, side, v)`). It takes
  effect as the guns are next loaded. The guns are not drawn: a gun already loaded keeps its shot.
- **Jev and Claude, as her captain, do not choose the shot.** They choose the plan; the routine
  turns it into orders, as for the aim. So no paid re-record is needed.

## Work breakdown (test-first)

Each step is a red test first, then the code, then `./scripts/test.sh check`, then a landing.
Every step changes the sham fight. So `golden check` is expected to differ in the sham fight only.
Each landing rewrites the coded matches (`match.ts --write`) and regenerates the captain's corpus
if her decisions change.

- **R1. The path inside her.** `strike.ts` reports a ball's line in her frame and its speed at the
  face, not only where it struck. In `rulings.ts`, a new `deckOf(cls)` lays out the deck, and
  `throughHer(...)` walks the path. Tests:
  - A ball from dead astern at upper-deck height crosses every gun crew's area. It puts out more
    men than one from 20 degrees on the quarter, which leaves by the side.
  - A ball through the side at long range stops within a few metres.
  - Over a fixed set of lines through the side, the mean is still about 2.5 men a ball.
  - Grape through the stern puts out more men than grape through the side.
- **R2. Guns along the path.** Tests:
  - A ball from astern along the starboard guns can dismount two of them.
  - A side shot's dismount rate over a fixed set of lines is still about 35%.
  - Grape dismounts none.
- **R3. Masts by section, and in the path.** The mast boxes take their section diameters.
  Tests:
  - A topgallant section is cut by fewer balls than a lower mast.
  - A raking ball can wound the mizzen.
  - Then the measure over the eight seeds, both aims, before and after, written into
    "As built".
- **R4. Her shot.** Tests:
  - Inside a cable and a half she orders grape; outside it, round.
  - A careful captain aiming at the rigging, within chain's reach, orders chain.
  - Her next loading takes the new shot.
- **R5. Words, the god view and the guide.**
  - The umpire's report counts the rake's dismounted guns and men.
  - The god view's frame carries each ruled ball's path inside her, and the page draws it. A unit
    test covers the geometry; the browser smoke test checks it draws.
  - `docs/player/gunnery.md` and the help say how raking works now.
- **R6. The roadmap and the record.** Update the roadmap's "Sails and canvas" item, as below. Then
  record the decisions, add the handoff entry and write "As built" here.

## The roadmap

The roadmap's "Sails and canvas" item (postponed by the user, 2026-12-05) already lists bending a
new sail in place of a split one and sails damaged by shot. Shot damage to sails has been built
since D8, and so have chain and bar shot. R6 rewrites the item to say what is still missing:

- **Repairs to sails in action:** the sailmaker's crew patching holes, and a split sail sent down
  and a spare bent in its place.
- **Chain and bar from the enemy:** they matter once her captain fires them (R4). With R4 built, a
  careful *Circe* can strip the Apollo's canvas, and nothing short of the retreat restores it.
- **The yards slung, and the rigging stoppered,** as ships did before action.

The item moves from "milestone 2 and the ship's stores" to milestone 2, step 7 (damage).

## Decisions for the user

1. **Keep the side shot's harm where it is,** so that the coded sham fight's balance and par hardly
   move, and let raking come out of the geometry. Recommended. The alternative is to let the
   geometry set side shots too. That would move the whole fight and send the corpus and the
   matches round again.
2. **Masts.** The user asked that a mast brought down by round shot be very rare. In the game now
   no single ball can fell a lower mast. Masts come down only from wounds added up, which is
   history's pattern. But over a long close action that was not rare. In 1812 HMS *Guerriere* lost
   all three masts to the USS *Constitution*, and HMS *Java* lost all hers. In the coded fights the
   Apollo's mainmast came down twice in six, both times under rigging fire. Recommended: keep wounds
   adding up, taper the sections (R3), and measure. If masts still come down in more than one coded
   fight in eight aimed at the hull, halve the wound a ball makes. The alternative is to halve it
   now, whatever the measure shows.
3. **"Round and grape",** a ball with a bag of grape on top: the period's usual load at close
   quarters. It would be a new shot for the player too, so a new order, fixture lines and a paid
   re-record. Recommended: not now; it goes with D12's re-record if the user approves that. Until
   then she loads grape alone.
4. **Our first lieutenant proposing grape to the player** at close range, as he proposes running
   out the guns. Recommended: not in this plan. It belongs with his other proposals, and the player
   can order it.

## Out of scope

- The shape of her bow and stern as curves. The hull stays a box for where a ball enters, and the
  thickness stays by face.
- Fire, explosions and the magazine.
- A ball that passes right through her and strikes a ship beyond her.
- Grape's effect on sails beyond what it does now.
