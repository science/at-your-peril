# The Great Guns: at a Mark, then a Sham Fight with a Lesser Frigate

**Orders understood by the parser** (2026-12-07, `every-order-understood.md`): the orders on deck this
plan names by their phrases are `Intent` kinds read by the layered parser (`command-system.md`, "Every
order goes through the parser"). The phrases here are examples the lexicon reads, not a fixed list; Jev
and Claude take other wordings. A new phrase or order goes in `src/command/deck-lexicon.ts` with lines
in every tier of the commands fixture, never in `src/cli/deck.ts`.

Status: **approved 2026-12-06, being built.** The user approved it with every recommended answer
("Decisions for the user" below). D7 was settled on 2026-12-07 (under D7 in the work breakdown);
D9, the opposing captain, has its own plan, `the-opposing-captain.md` (proposed, no go-ahead);
D8, the rulings, is to have its own plan, from the user's notes under model 5. This is Part D of sea trials
(`milestone-1.5-sea-trials.md`), reshaped by the user's proposal below. It replaces Part D's
outline there and model 7 of `working-up.md`; where they differ, this file holds. Research:
`docs/references/gunnery.md` (the Regulations of 1808, Douglas's *Naval Gunnery*, Broke's memoir,
Adye's range tables, Falconer, the sham fights of 1709 and 1789, the frigate classes).

## The user's proposal

The user proposed (2026-12-06):

- For the first gunnery exercises, the Apollo is pitted against a **lesser British frigate**: a
  smaller fifth rate of an English class.
- Her orders say that **blank charges** are to be fired.
- **Observers aboard both ships declare damage** and enforce the limits it causes. Nobody is
  killed or hurt, but men, guns, sails and other gear are put out of action, realistically, as
  the fight goes on.
- The user asked to be told if this departs too far from how the Royal Navy worked.

## How far it departs from the period

In short: the blank powder and the sham fight are period practice; the observers who rule on
damage are not. They are about seventy years too early. The departure is small enough to keep, if
the game is honest about it in the Port Admiral's orders (decision 1).

What the sources show (`docs/references/gunnery.md`, sections 1 and 2):

- **Most gun exercise was dumb show.** The crews cast loose, ran out, pointed and went through the
  motions of firing and loading without powder. The Regulations of 1808 told the captain to
  exercise his people "frequently", and nothing more. No standard gun drill existed until 1817
  (Douglas).
- **Powder for practice was very small.** For a ship of one deck the gunner might issue, each
  month, one charge and one shot for a quarter of her upper-deck guns. For the Apollo that is six
  or seven live rounds a month for the whole ship, and half that after her first six months.
- **Blank cartridge at exercise was normal.** The same Regulations warn the gunner not to let ball
  cartridges get among "the blank cartridges issued to exercise".
- **Keen captains fired at a mark.** Broke of the *Shannon* gave each gun three shot at a beef cask
  with a four-foot square of canvas, at 300 to 400 yards, and it "was always cut to pieces". He
  also threw a cask overboard without warning and called two guns' crews to sink it. This cost far
  more powder than the allowance.
- **Sham fights happened, but rarely, and with no judge.**
  - Off Plymouth in August 1789, two divisions of the fleet fought a mock engagement before George
    III. Ships showed rigging damage by letting fly their topsail sheets, and the "French" side
    struck by prearrangement. This was off the game's own port.
  - In 1709 the privateer captain Woodes Rogers fought a sham fight between his two ships, "firing
    with Ball excepted". To make it real he had two men splashed with red lead and sent down to the
    surgeons, who dressed them.
  - No case was found, 1793 to 1815, of two King's ships firing blank at each other as training.
    It may exist in a log; it was certainly not common.
- **Umpires belong to the 1880s.** Neutral officers ruling ships and men out of action first appear
  in the Navy's annual manoeuvres from 1885. In 1789 the damage was acted, and the result fixed
  beforehand.

So the game invents one institution: officers who rule, broadside by broadside, what each shot
would have done. Everything around it is of the period: the blank powder, a zealous Port Admiral, a
sham fight off Plymouth with a precedent before the King, men marked with red lead and sent below,
and sails let fly to show damage. The game keeps to the period's words for it: the Port Admiral
appoints **umpires** (an English word of the time, for an arbiter) and draws up the rules himself,
as his own experiment.

## What the plan keeps, and what it adds

Kept as the user proposed:

- **A sham fight** between the Apollo and a lesser British frigate, with blank powder, ordered by
  the Port Admiral in working up.
- **Umpires aboard both ships** who rule what each broadside would have done, and enforce it. Men
  are marked with red lead and sent below as out of action. Guns are ruled dismounted, sails shot
  through, spars wounded, rigging cut. Nobody is hurt.

Added by this plan:

- **Live fire at a mark first.** Before a gun can be pointed at a moving ship, the gun model has to
  be built and calibrated against period figures. The plainest test is Broke's: a beef cask with a
  square of canvas, moored at 300 to 400 yards, three round shot a gun. That was the period's own
  best practice, and it is built first as `npm start great-guns`. It goes on the working-up board
  ahead of the sham fight if the user agrees (decision 2).
- **A powder allowance.** The Port Admiral issues a special allowance of blank for the day, so many
  rounds a gun, far above the Regulations' monthly figure (his letter says so). The gunner reports
  what is left. A captain who opens fire at a mile wastes it.
- **Notional shot that flies.** The umpires' rulings come from the same shot the game will fire for
  real in milestone 2. Each gun's shot is flown through the air with its own errors, and the umpire
  rules on where it would have struck. In milestone 2 only the label changes: "ruled dismounted"
  becomes "dismounted". The god view draws the notional shot and its fall.

## Why this is most of milestone 2's fighting

The roadmap's milestone 2 ("two ships and the gun") lists nine steps. This plan builds, against a
friend and at a smaller scale:

- step 2 (a second frigate class, here British), step 6 (gunnery), step 7 (damage, as rulings),
  step 8 (a coded enemy captain) and step 9 (the god view for combat);
- step 1 (many ships) and most of step 5 (orders against a target, through keeping station) are
  already built.

What it leaves to milestone 2: perception and contacts (sighting and identifying a stranger, fog of
war), a French frigate under false colours, real shot and real casualties (the wounded, the
surgeon), fire, and a captain who flees or strikes by the odds rather than by an umpire's ruling.
Milestone 2 becomes smaller: mostly "the stranger". The roadmap is updated to say so.

## The opponent

**Recommended: a Thames-class 32-gun frigate** (decision 3). She is the best fit in the research:

- **A wartime class of the same years as the Apollos:** seven ships launched 1804 to 1806 (*Circe*,
  *Pallas*, *Jason*, *Thames*, *Hebe*, *Minerva*, *Alexandria*), a revival of Bately's Richmond
  class of 1757.
- **Clearly lesser:** gun deck 127 ft against the Apollo's 145, beam 34 ft against 38, 658 tons
  against 943 to 956, a complement of 215 against 264.
- **Lighter guns:** 26 long 12-pounders on the upper deck, against the Apollo's 18-pounders. Her
  long 6-pounders were replaced by 24-pounder carronades before the first was completed, which
  gives 8 on the quarterdeck and 4 on the forecastle (inference from Winfield, as Wikipedia cites
  him; to be checked).
- **Weight of metal in one broadside:** the Apollo's 13 long 18-pounders, 2 long 9-pounders and 7
  32-pounder carronades throw about 476 lb; the Thames's 13 long 12-pounders and 6 24-pounder
  carronades about 300 lb. At long range only the long guns count: about 252 lb against 156.
  The carronades, short-range guns, narrow the gap close in.

The game would name her as one of the seven. The plan's recommendation is HMS *Circe* (1804); the
user may prefer another. Below she is "the *Circe*".

**Her sailing.** No sea-trial figures for the class are in the research yet. D7 looks for them;
failing that, her hull and rig are the Apollo's scaled to her dimensions, and the trials report
checks that she is a little slower and no closer-winded.

## Demo script (the acceptance test, `test/cli/sham-fight-demo.test.ts`)

1. `npm start working-up -- --station sham-fight`. The Port Admiral's orders: the Apollo and the
   *Circe* are to exercise their people at a sham fight with blank powder, as was done off this port
   before His Majesty in 1789; ten rounds of blank a gun are issued for the purpose; a lieutenant
   of the flagship goes aboard each ship as umpire, to rule by the articles annexed. The *Circe*
   lies hove to two miles to windward of a start line. The second lieutenant brings the captain a
   rumour: a prime seaman drinking with the *Circe*'s people last night learned that they are all
   lubbers, so the Apollo should outsail and outgun her, if she is careful not to close where they
   can hardly miss (D7, settled).
2. "Beat to quarters." Ten minutes to clear for action. "Cast loose your guns." The first
   lieutenant: "Guns cast loose, sir, loaded with blank." "Run out your guns."
   (Changed by every-order-understood.md O2, 2026-12-07: clearing takes six minutes and casts the
   guns loose itself, so "cast loose your guns" is answered "The guns are cast loose already, sir."
   Blank issued draws the live charges (`issuePowder`); "run out your guns" loads the empty guns
   with blank and hauls them out.)
3. She crosses the start line. The *Circe* fires a gun, fills, and comes down toward her.
4. "Keep station on her lee beam, two cables off." The master closes. The lieutenant of the main
   deck: "Starboard guns bear, sir." "Fire as they bear."
5. The broadside goes. Our umpire, from his glass: "I make it four shot in her hull, sir. I rule
   her number five gun dismounted and eleven men out of action. Her fore topsail is ruled shot
   through." Aboard the *Circe* her fore topsail sheets are let fly.
6. Her broadside answers. Her umpire's rulings reach us through ours: "Six men of our main deck
   guns out of action, sir, marked and sent below. The mizzen topsail brace ruled cut." The mizzen
   topsail yard cannot be braced until the boatswain's mates have knotted it: "Mizzen topsail
   brace knotted, sir."
7. Broadsides go on. Our fire slows as crews thin. At last: "The umpires rule the *Circe* beaten,
   sir. She has hauled down her colours." The exercise is finished; the master remarks on the time,
   the men and guns ruled out of action, and the powder left.
8. "Beat the retreat." The rulings are lifted, and the men marked with red lead come up again.
9. Free play: open fire at a mile and the shot falls short and the powder runs out; let her cross
   your stern and she rakes you, and the ruling for a raking broadside is heavy. Engage her to
   leeward under a press of sail and your heeled lee guns cannot reach her; close her from
   leeward and your weather guns fire over her into her rigging.

## The models

### 1. The guns and the quarter bill

- **Armament on the class.** `ShipClass.guns` (a number today) becomes a list of guns. Each has its
  kind, its side, its port's place along the hull and its height above the water, and its deck.
  - The Apollo: 26 long 18-pounders on the upper deck; on the quarterdeck 2 long 9-pounders and 10
    32-pounder carronades; on the forecastle 2 long 9-pounders and 4 32-pounder carronades.
  - The *Circe*: 26 long 12-pounders; 8 24-pounder carronades on the quarterdeck and 4 on the
    forecastle.
  - The figures for each kind (weight of shot, charge, crew, ranges) are a table in
    `src/ship/guns.ts`, from the research.
- **One crew fights a pair of guns.** For action on both sides "the 2d captain of each gun became
  acting captain of the opposite piece" (Douglas, of the *Shannon*). So a ship fighting both
  broadsides fires each at about half the rate. A carronade's crew is too small to divide: only
  half the carronades can be served when fighting both sides.
- **Crew sizes:** Falconer's (1780) 9 men to a long 18-pounder, 7 to a 12-pounder and 6 to a
  9-pounder, each with a boy to bring powder; four to a carronade (the French manual of 1815, as
  Douglas gives it; no British figure was found). (Research addendum, section 6.)
- **The quarter bill.** The crews come from the complement: so many men at the guns, the rest at the
  sails and braces, the marines, the powder-men and the officers. The bill is a list of groups with
  sizes, as `ships-company.md` plans, not individual men.
- **A gun's state:** housed and secured, cast loose, loaded (with what), run out, fired, sponged and
  loading, or out of action (ruled dismounted, or its crew all out of action). Casting loose needs
  the ship cleared for action, as `quarters.md` said it would.

### 2. Loading and the rate of fire

- **Reload time** by the kind of gun, the crew's training and the crew's strength:
  - a crack crew about 70 s a round (the *Dreadnought*, three broadsides in three and a half
    minutes, 1805);
  - a well-drilled crew about 100 s (Collingwood's standard: three in five minutes);
  - an average crew about 120 s, and a new ship's company slower. **No period source gives an
    average figure**; this is an estimate, to be tuned in play.
  - A crew short of men reloads slower, down to a floor below which the gun cannot be worked.
  - Each gun's round is its own: the figures above are means, and every load and run-out takes its
    own time about them ("Decided here", ragged fire).
- **Shot:** round, double, bar or chain, grape and canister. Their ranges are in Adye's table.
  Bar shot and grape are not used beyond about two cables (the French rule in Douglas). Double shot
  shortens the range ("the great uncertainty of this practice at long ranges", Douglas).
- **In the sham fight the guns are loaded with blank**, and the umpire rules as if they held the
  shot the captain ordered ("load with double shot").
- **Powder:** each blank fired is counted against the day's allowance. The gunner reports when a
  quarter is left and when it is gone.

### 3. Laying, the roll and firing

- **Arc:** a broadside gun was trained forward and aft with crows and handspikes. She bears when
  the target lies inside its arc (the arc's width is a figure for D4 to source or estimate).
- **Elevation** comes from the range the gun's captain judges, with an error that grows with the
  range. Adye's table gives the first graze for each elevation and charge (below).
- **The roll.** The game has heel but no roll. This plan adds a roll from the sea: an oscillation
  about the heel, at the ship's own roll period (about 8 s for a frigate: Douglas's ship "rolling
  eight degrees, performing each roll in about four seconds"),
  with an amplitude from the wave height and her heading to the sea. It does not change the
  sailing forces, and it draws on a stream of its own, so every existing game and every par stays
  as it is (proved by the golden-hash check). The gun's angle to the horizon at any moment is its
  elevation on the carriage plus the heel plus the roll, taken on its own side.

#### Heel: one side reaches, the other cannot (the user, 2026-12-06)

The gun is fixed to the deck, so the ship's heel tilts every gun with it, and the carriage can
raise or lower the gun only so far: about 9 degrees up, and only about 4 down, because the truck
carriage, not the port, limited depression ("insufficient depression, preventing a ship from firing
her weather guns at point-blank when listed more than four degrees", Pechell, 1825; research
addendum, section 3).

- **The low side** (the lee side, heeled toward the water) points down. The gun's captain makes up
  the heel with elevation. Past the carriage's limit he cannot, and the gun's longest reach is cut
  short. If the carriage elevates 10 degrees, then heeled 8 degrees she ranges as a level gun at 2
  degrees, not 10.
- **The high side** (the weather side) points up. It reaches farther. Close in, it cannot be
  depressed enough, and its shot passes over the hull into the rigging. This is the ship to
  leeward firing high, at her enemy's spars and canvas, as the French were said to prefer (to
  confirm in the research).
- **The target's heel matters too.** A ship heeled away from the guns shows her bottom on that
  side, and shot there is ruled below the waterline: a leak when she comes upright. Heeled toward
  them, she shows her deck and her rig.
- **Ports awash.** A port whose sill goes under the water cannot be opened, or must be shut. In a
  ship of the line the lower-deck sills stood about 4 to 5 ft above the water, so they went under
  at roughly 11 degrees of heel and roll. The *Droits de l'Homme* (74) could not open hers against
  two frigates in the gale of January 1797 (James: her ports were 14 inches nearer the water than
  usual, and "obliged to be shut almost as soon as opened"). A frigate's battery stood higher: Steel's
  rule is six to seven feet for frigates, five to six for ships of the line, and his tables give 7 ft
  8 in for an 18-pounder 36 and 7 ft for a 12-pounder 32. The model takes 7 ft 6 in for the Apollo,
  so her lee ports go under at about 21 degrees of heel and roll; 7 ft for the *Circe*. That matters
  to the Apollo only in strong winds with a sea, and a little sooner to the *Circe*. The rule: a gun
  whose port goes under at the bottom of the roll on its side is ruled unfit to fight, and the
  lieutenant of the deck says so ("Lee ports are awash, sir: we cannot open them").
- **The officers know it.** The master and the first lieutenant warn when the side engaged cannot
  reach her, or will fire over her, or is awash, and propose the remedy (shorten sail to bring
  her upright, or take the other gauge).

#### The roll: waiting for the moment, and the error of missing it (the user, 2026-12-06)

A loaded gun is not fired the moment it is loaded. The gun's captain waits for the right moment in
the roll, by the period's rules:

- "Aim at her hull": fire as she comes upright ("to fire when the vessel is nearest on an even
  keel", the usual rule in Douglas).
- "Aim at her rigging": fire as the engaged side rises, "because, in the rising motion, the shot
  which miss the hull may take effect in the masts or rigging" (the French rule in Douglas).

So the roll costs time and accuracy:

- **Time:** each gun fires at the first moment that it is loaded, the target is in its arc, and the
  roll is in its window. On average the wait is about half a roll period, and at worst a whole one.
  In a smooth sea there is hardly any roll, and no wait. A broadside fired together waits for one
  window that suits every gun on that side; a gun still loading misses it and waits for the next.
- **Accuracy:** the gun's captain fires inside the window, early or late by his crew's training. The
  roll angle at the moment he fires is added to the gun's elevation. Passing upright in a roll of 5
  degrees either way every 10 s, she turns about 3 degrees a second, so one second late is an error
  of about 3 degrees, hundreds of yards at long range. A crew that waits
  well hits more. This is a sum at the moment of firing, not a simulation of the roll's motion.
- **Fire as they bear** lets each gun take its own window; **a broadside** puts all the shot in one
  window, at once, with the error of one moment for them all.
- **The orders,** in Falconer's words of command where they fit:
  - "cast loose your guns", "run out your guns", "house your guns", "secure your guns";
  - "load with round shot / double shot / bar shot / grape";
  - "fire as they bear" (a standing order: Broke's "fire on the enemy as soon as the guns bore");
  - "fire a broadside" (every gun that bears, at once);
  - "aim at her hull", "aim at her rigging";
  - "cease firing".
  The crews do Falconer's intermediate steps (level, take out tompions, prime, point, sponge, load,
  shot) themselves; they are steps in the reload time, not orders. Firing by divisions was in the
  first draft of this plan, but no period source describes it, so it is left out.

### 4. The shot in flight and where it falls

- **A trajectory, not a hit chance.** Each shot leaves the muzzle at its kind's velocity, with
  errors in elevation (the roll, and the gun's captain's judgement of range) and in line. It flies
  under gravity and air drag.
- **Calibrated against Adye's tables** with trials-style tests, as the sailing model was:
  - long 18-pounders, first graze (1796): 2 degrees, a third charge, 1,200 yards; 4 degrees, 1,600;
    7 degrees, 2,150. A quarter charge: 1,000, 1,500 and 2,020. Double shot at 2 degrees: 500 yards.
  - the long 12-pounder has no separate figure. The plan's estimate: the same muzzle velocity at the
    same fraction of charge, so a little shorter only through the lighter ball's greater drag.
  - carronades (1798, a twelfth charge): 32-pounder point blank 330 yards, 1 degree 560, 2 degrees
    830, 5 degrees 1,087; 24-pounder 300, 500, 780, 1,050. Douglas says these overrate the
    carronade, which stood 9 to 12 ft above the water. He gives a 24-pounder carronade's point blank
    as about 218 yards. The tests take Douglas's figure for the point blank and Adye's as an upper
    bound.
- **Hit rates are not in the sources.** They come out of the trajectory and its errors, with one
  check against the period: a crack crew's three shot a gun, 84 rounds, at Broke's cask at 300 to
  400 yards, put enough through the four-foot canvas to "cut it to pieces", and an average crew
  plainly fewer.
- **What it strikes:** the target's hull (her length, beam and height above the water) or her rig
  (each mast's spars and sails, from the sail plan's centres and areas). A shot falling short
  grazes and may ricochet into her, as gunners of the time counted on.
- **Raking:** a shot down her length from ahead or astern passes through more of her, and its
  ruling is heavier.
- **In the sham fight the shot is notional.** The god view draws it, and its splash or strike. The
  captain's view gets only what an officer could see or the umpire says. At the mark, the shot is
  real.

### 5. The umpires' rulings

A strike is ruled by tables drawn up for the game. **No period figures for damage per hit were
found**, so the tables are design figures, kept in one file for review and tuning. The rulings are
drawn from the umpire's own stream of chance, so the fight replays exactly.

- **Hull:** men out of action (splinters), from the gun crews and others on the deck struck; a gun
  ruled dismounted if the shot came in near its port; a shot below the water ruled a leak (noted,
  not yet modelled: the pumps come with milestone 2).
- **Rig:**
  - a sail ruled shot through: it draws less, and the canvas model's limit for it is lowered, so it
    splits sooner. Shot through badly, it is ruled shot away: the hands let fly its sheets, as the
    ships did in 1789, and it is taken in.
  - rigging ruled cut: a brace or sheet means that trim group cannot be worked until repaired; a stay
    or shrouds lower the spar's rating.
  - a spar ruled wounded: its rating is lowered, so a wind it would have carried may now carry it
    away, through the existing rig model. Ruled shot away: as a spar carried away today, with every
    sail above it.
- **Steering:** the wheel or the tiller ropes ruled shot away: she is steered from below by
  relieving tackles, slower, until they are rove again.
- **Enforced in the simulation, not left to the player.** A man ruled out of action is marked with
  red lead and sent below, and is taken from his group. Fewer men at a gun reload it slower. Fewer
  men at the braces and aloft work the sails slower: the sail-handling times take the group's
  strength. A gun ruled dismounted cannot be fired.
- **Repairs:** the boatswain's mates knot and splice cut rigging in action, a few minutes for each.
  The carpenter fishes a wounded spar, which takes longer and is done only once the firing stops.
  Guns ruled dismounted stay out for the rest of the exercise.
- **Lifted at the retreat:** "beat the retreat" after the fight ends the rulings, and every man
  returns to his station.
- **Ruled beaten:** a ship is ruled beaten when so many of her people are out of action, or so many
  of her guns, or she cannot be worked. The thresholds are design figures.

#### The user's notes for D8 (2026-12-07)

The tables will have to be guessed at. The hard parts are **where a ball strikes** and **how much
harm it does**. And some balls are reported to have bounced off planking heavy enough to stop
them, doing no harm at all.

What is built already answers the first of these:

- **Where it strikes is worked out by the flight, not drawn from a table.** Each `ShotStruck`
  (D5, `src/orders/shot.ts`) names the part struck (her hull, a sail, a mast), the face of the hull
  (side, bow, stern or deck), the side, the place along her length and the height, whether it is
  below the water, and whether it rakes her. A grape or canister strike counts its balls.
- **The ball's speed when it strikes is recorded too.** So harm can follow from what the ball
  still carries, not only from where it lands.

What D8's plan must add:

- **Whether it goes through.** Harm starts from the ball's speed at the strike against the
  thickness of oak at that place. A ball that cannot pierce the side lodges in it or falls back
  into the sea, which is the user's bounce, and does no harm within. At long range, a 12-pounder
  against a frigate's side will often fail. Research needed: period figures for the penetration
  of shot into oak by velocity (Robins, Hutton, Douglas), and a frigate's scantlings (the
  thickness of wales, planking and bulwarks, Steel). This replaces a hit-or-miss table with one
  sourced rule.
- **What a ball that goes through does.** Splinters among the men nearest the place struck
  (the quarter bill's groups, by deck and by position along her length); a gun dismounted if it
  enters close to that gun's port; a leak if below the water; more harm along her length if it
  rakes. Each is a chance, drawn from the umpire's own stream: these are the guessed tables.
- **The rig.** A hole in a sail by the size of the shot; a mast or yard wounded by the share of
  its thickness struck; rigging cut by chance as the ball passes through the rig.

### 6. The opposing captain

**Planned in detail in `the-opposing-captain.md`** (proposed 2026-12-07): at the user's direction,
one agent decides for her captain, master and crew; Jev chooses his plan from options built out of
what he knows; coded routines carry the plan out and stop to ask again when it stops making
sense; coded rules decide offline, in tests and in par. Where it differs from what follows, that
file holds.

A coded captain commands the *Circe*, as the boat's officer commands the cutter
(`src/orders/boat-officer.ts`). No AI. He uses the same order system the player does. His ship
has hands and a commander, and no officers who notice (decisions.md, 2026-12-07): he is a
commander under the rules of `people-aboard.md`, M3, and its "Requirements this places on D9".
Her quarters and guns are worked by the same code as ours (`people-aboard.md`, M2, built): every
quarters, gun and firing order takes the ship last, and what happens aboard her is in her own
`events`.

- **His temperament** is drawn from the day's dice:
  - eager: he closes to a cable and fights broadside to broadside, firing at the hull, as Broke
    ordered ("Kill the men and the ship is yours");
  - careful: he stands off at three cables and fires at the rigging, to cripple the bigger ship.
    Douglas: at canvas in strong winds, at the spars in light.
  The eager captain takes the weather gauge when he can, to choose the range. The careful one is
  content to leeward, where his heeled weather guns throw high, into the Apollo's rigging. Both
  shorten sail when the heel would put their lee guns out of reach or their ports under.
- **His tactics:** he closes to his range on the Apollo's beam through keeping station
  (`src/crew/station.ts`). When she lies across his bow or stern within range, he bears up or luffs
  to rake. When raked, he turns to bring his broadside to bear. He fires as his guns bear.
- **He knows he is weaker.** His lighter shot reach less far and strike less hard, so he looks to
  manoeuvre and to the Apollo's rigging.
- **He strikes,** hauling down his colours, when the umpires rule his ship beaten. Our ship can be
  ruled beaten the same way, and then the exercise is lost.

### 7. The exercises and their judging

- **At a mark (`great-guns`):** a beef cask with a four-foot square of canvas, moored where the
  start line puts it at 300 to 400 yards on her beam. Each gun on the engaged side fires three
  round shot, as Broke's did. Timed from the first gun to the last, scored by hits on the canvas
  and the cask. Par is the master and the gunner's own run, an average crew firing as they bear.
  Real shot: the powder and shot are a special issue, as the Port Admiral's orders say.
- **The sham fight (`sham-fight`), a new exercise kind, `engage`.** The *Circe* lies hove to two
  miles beyond a start line, on a side drawn from the day's dice (to windward or to leeward). She
  fills and comes on as the Apollo crosses the line, as the hoy slips her buoy.
  - **Finished** when either ship is ruled beaten, or the time allowed runs out, or both ships have
    spent their powder.
  - **Accomplished** when the *Circe* is ruled beaten inside the time allowed.
  - **Graded** from the time to her striking, the men and guns ruled out of action aboard us, and
    the powder used. Par is the fight the master and first lieutenant make with the same coded
    tactics her captain uses, on the same seed (decision 4).
  - **A rule of the exercise:** the ships are not to close within half a cable, and a closer
    approach is a foul, which costs as a hard blow does (decision 7). It keeps the blank wads and
    the hulls apart, and boarding out of an exercise that has no boarding.
- **On the board:** a third part of working up, "exercising the great guns": the mark, then the
  sham fight (decision 2). The Port Admiral's orders and letters name it, as they name parts 1 and
  2.

### 8. The officers at the guns

- **The first lieutenant:** "Guns cast loose, sir"; "She'll bear in two minutes, sir"; when the
  powder is low; and "Shall I beat to quarters?" (already built) when the sham fight is in hand.
- **The lieutenant of the main deck:** "Starboard guns bear, sir"; "Starboard battery loaded."
- **The gunner:** the powder left.
- **The master:** warns of a raking position coming ("She'll cross our stern in a minute, sir.
  Shall I bear up?"), through the existing findings and the re-raise rule. He warns too when the
  heel works against the side engaged: "She's heeling too much for the lee guns to reach her, sir.
  Shall I take in the topgallants?"
- **The lieutenant of the deck** reports ports awash, and what the heel does to his guns ("We're
  firing over her, sir").
- **Our umpire** reports each ruling against us, and what he makes of our fire on her. **The
  officer of the watch** reports what can be seen of her: her sheets let fly, her fire slackening,
  her colours.

### 9. The god view

Arcs of fire for each battery and the guns that bear; notional shot in flight and its fall; the
umpires' rulings as a log; a damage panel for each ship (men by group, guns, sails, spars,
rigging); the powder left; the roll. The frame already reserves `projectiles` and `effects`.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle, ends with a green `./scripts/test.sh` and lands. Each brings
its god-view layer, help topic and player-guide page where it has a player-facing part. Steps that
must not alter the existing game prove it with `./scripts/test.sh golden check`.

1. **D0, this plan and the research note** `docs/references/gunnery.md` (done with this plan).
2. **D1, the roll** (built 2026-12-06: `src/sailing/roll.ts`, `test/sailing/roll.test.ts`,
   `ShipFrame.pose.roll`, the god view's "heel + roll" chart line and readout). Roll from the sea
   about the heel, at the ship's roll period. As built it draws on no stream at all: it is a pure
   function of the time, the ship and the sea, with a phase fixed by her id. Tests: no roll in a smooth sea, more in a bigger sea
   and with the sea on the beam. Golden hashes unchanged.
3. **D2, the guns and the quarter bill.** The gun table with each carriage's elevation and
   depression limits, the Apollo's armament with each port's height above the water, the quarter
   bill's groups, the gun states. "Cast loose your guns", "run out your guns", "house" and
   "secure", gated on being cleared for action. Ports awash: a lee port that goes under at the
   bottom of the roll cannot be opened. The god view's gun layer. A short research addendum for
   the port heights, the carriage limits and the roll period.
   Built 2026-12-06: `src/ship/guns.ts` (the kinds, `armament()`, `portSillAt`), the Apollo's
   armament, `src/crew/quarter-bill.ts`, `src/orders/guns.ts` (`castLoose`, `runOut`, `secureGuns`,
   `stepGuns`, `portAwash`), the deck orders in `src/cli/deck.ts`, `ShipFrame.guns`, the "gun ports"
   layer, help topic `gunnery` and `docs/player/gunnery.md`; the research addendum is in
   `docs/references/gunnery.md`.
4. **D3, loading.** Reload times by kind, training and crew strength; the kinds of shot; the powder
   count. Tests against the *Dreadnought*'s and Collingwood's rates.
   Built 2026-12-06: `src/crew/gun-drill.ts` (the round's steps and the pace by skill, kind and men),
   `CrewSkill.gunnery`, `ShotKind` in `src/ship/guns.ts`; in `src/orders/guns.ts` loading on the way to
   running out, `loadWith`, one loading at a time for each pair's crew, `issuePowder` and the gunner's
   reports; "load with grape" and "double shot your guns"; the frame's charge and powder and the god
   view's Guns panel.
5. **D4, laying and firing.** Arcs; elevation within the carriage's limits after the heel, so the
   low side's reach is cut and the high side fires over a close target; the roll window and the
   wait for it; the error of firing early or late; "fire as they bear", "fire a broadside", "aim at
   her hull / rigging", "cease firing". Tests: heeled, the lee guns fall short where the weather
   guns reach; a broadside waits for one window, guns firing as they bear each take their own; in a
   smooth sea there is no wait.
   Built 2026-12-06: the gunner's range table (`grazeRange`, `elevationFor` in `src/ship/guns.ts`),
   `src/crew/laying.ts` (the judged range, the carriage's limits after the heel, the moment's error),
   `src/orders/firing.ts` (`setGunTarget`, `fireAsTheyBear`, `fireBroadside`, `aimAt`,
   `ceaseFiring`, `stepFiring`, the `Shot` record), the words of command, `ShipFrame.shots`, the "fall
   of shot (table)" layer and help topic `firing`. Nothing in play names a target yet: D6's mark and
   D11's ship will.
6. **D5, the shot in flight.** Trajectory with drag and errors; strikes on a hull and a rig; the
   graze and ricochet. Tests against Adye's and Douglas's ranges.
   Built 2026-12-06: a new layer `src/ballistics/` (rank 2, pure physics). `flight.ts`: a ball under
   gravity and drag with a sphere's drag curve through the speed of sound; muzzle velocities fitted
   to the ranges (long guns 538 m/s, first grazes within 4% of Adye's for the long 18; carronades
   220 m/s, Douglas's 218 yd point blank, short of Adye's carronade table, which stays the gun
   captain's table); double, bar, chain, grape and canister fitted to Adye's ratios; grape and
   canister as cones of balls; the graze and ricochet below 6 degrees (since 2027-01-01 a ball keeps the
   more of its speed the flatter it meets the water: `docs/review/shot-through-the-side.md`). `strike.ts`: her hull, each
   sail set and each mast as boxes heeled with her; through sails, stopped by hull or mast; raking;
   below the waterline when heeled away; the balls of a cone that fall on her. `src/orders/shot.ts`:
   each gun fired looses its shot, flown in 0.02 s steps against every other vessel; `ShotStruck`
   events (significance 0, for D8's rulings); `world.gunnery`. Each shot's own errors (line 0.5
   degrees, elevation 0.3, velocity 2%) are drawn when it fires. Grape and canister are laid at her
   upper works (`DECK_AIM_M`), round shot between wind and water. `Frame.projectiles` and
   `Frame.effects`, the god view's "shot in flight" layer and the Guns panel's strikes.
   **Then the fall of shot** (`fall-of-shot.md`, built 2026-12-06 after the user asked why
   carronades all fell short): the gun captains lay by a table worked out from the flight, keep
   one estimate of the range for each target, and correct it from where their shot falls; the
   officer of each deck reports a broadside's fall; with blank powder the umpires call it.
7. **D6, the mark.** Broke's cask; `npm start great-guns`, timed and scored; its par; its demo test
   `test/cli/great-guns-demo.test.ts`; help topic `gunnery`, `docs/player/gunnery.md`.
   Settled as it was begun (2026-12-06; figures marked ESTIMATE are design figures):
   - **The mark** is a new sea object, `cask`: a beef cask moored, 0.7 m across and 0.45 m out of
     the water, with Broke's four-foot square of canvas on a staff above it, its foot 0.6 m above the
     water (ESTIMATES), turned to face her firing station. A ball goes through the canvas and flies
     on; one into the cask stops there. The gun captains aim at the middle of the canvas.
   - **The layout:** she begins under topsails on a beam reach, the cask a mile and a half ahead on
     her lee bow; held on, her course passes it 350 yards abeam. No start line: the clock is the
     guns'. The exercise names the cask as the guns' target, and issues three round shot for each gun
     of one broadside (66 filled cartridges: decision 8).
   - **Her firing station:** hove to with the cask 350 yards on her lee beam. "Bring to by the cask"
     takes her there, as "bring to by the mark boat" does in its trial.
   - **Timed** from the first gun fired at the cask to the fall of the last shot, once every
     cartridge issued is fired. **Scored** by the shot that struck the canvas or the cask, each
     counted once, with the canvas and the cask also told apart.
   - **Par** is the master and the gunner's own run on the same seed, with her own crew: beat to
     quarters, bring to at the firing station, run out the lee guns and fire as they bear. It gives
     a par time and par hits.
   - **Graded:** accomplished when every round is fired inside the time allowed (half as long again
     as par, rounded up to the half hour, as for every trial) with at least half par's hits;
     highly creditable with par's hits or more inside par's time and a sixth; creditable with
     three quarters of par's hits; satisfactory otherwise (ESTIMATES).
   - **The words:** the Port Admiral's orders for the trial, the first lieutenant's report at the
     end (rounds, time, hits on the canvas and in the cask, against par), the hits in `status`, the
     cask in the god view's objects, the exercise's tally in the frame and the Guns panel.
   - **The check against the period** (model 4): a crack crew's hits at the cask are well above an
     average crew's, and enough to cut the canvas to pieces.
   - **Found on the way, and mended:** at 350 yards a crack crew hit the cask *less* often than an
     average one. Two causes. Each shot's spread (0.5 degrees in line, 0.3 in elevation) was the
     gun's alone, so drill made no difference to it, and close aboard the misjudged range hardly
     moves the shot. And a crack crew took 80% of its first miss out of its estimate, though close
     aboard that miss is mostly the shot's own scatter, so it chased the scatter. Now:
     - part of the spread is the gun captain's pointing, which drill narrows (`shotSpread` in
       `src/crew/laying.ts`). An average crew's spread is as it was; a crack crew's is about 0.38 and
       0.25 degrees; a raw one's wider (ESTIMATES);
     - the share of a miss corrected weighs his misjudgement of the range against one shot's own
       scatter at that range, as a running average weighs a reading by how far it can be trusted
       (`correctionShare`, `fallScatter`). Far off it is much as before; close aboard it is small.
       A crack crew weighs it rightly, a raw one takes 40% of that (ESTIMATE). The middle of a
       broadside's fall is trusted more than one shot's.
     Three shot a gun at 350 yards over three seeds, 66 rounds each: a raw crew about 6 hits, an
     average one 7, a crack one 9 (`test/orders/shot.test.ts`).
   - **Changed as it was built:** hove to she drifts down on the cask at nearly a knot in a moderate
     breeze, so a station at 350 yards had her firing her last rounds at under 100. Her firing
     station is some 450 yards off (`MARK_RANGE`, 410 m), and shot fired from nearer than 300 yards
     is not counted (`MARK_NEAREST`, 274 m), which also stops a captain closing to pistol shot and
     gives the clock its meaning: a quick crew fires more of its rounds before she drifts too close.
     The orders, `course` and the tally say so.
   - **What par comes to** (seeds 1 to 8, an average crew in the trial's force 4 and slight sea):
     about 4 minutes 8 seconds and 2 to 6 hits of 66, fired as she drifts from about 410 to 300 m. The
     roll, though under two degrees, throws a shot fired a little early or late more than its own
     spread does, so a seaway costs more hits than the range. A crack crew in the trial does no
     better in hits, firing from farther off because it fires faster.
   Built 2026-12-06: `cask` in `src/objects/objects.ts`; `markStrikes`, `CASK` and `CANVAS` in
   `src/ballistics/strike.ts`; the strikes on a mark in `src/orders/shot.ts` (each `ShotStruck` names
   its `flight` and where it was fired `from`); `shotSpread`, `judgingSpread`, `fallScatter` and the
   new `correctionShare` in `src/crew/laying.ts`; the exercise kind `mark` (`Mark`, `MarkProgress`,
   `GunnerySeen`, `markExercise`, `judgeMark`, `markStation`, the event `FiringBegun`) in
   `src/exercise/exercise.ts`; `markGrade` and `MarkMeasures` in `src/exercise/result.ts`;
   `gunnerySeen` in `src/orders/firing.ts`; `markOrders` and par's hits in `src/exercise/par.ts`;
   the trial `great-guns` in `src/exercise/trials.ts` (last in the list); `engaged()` counts the
   mark (`src/orders/quarters.ts`), so the first lieutenant offers to beat to quarters and does not
   ask to beat the retreat; the words in `src/present/text.ts` (`markFinished`) and
   `src/exercise/orders.ts`; `ExerciseFrame.mark`; the god view's cask, firing station and
   300-yard ring, and its trial panel; help topic `mark`; `docs/player/gunnery.md` ("Firing at a
   mark"). Tests: `test/exercise/great-guns.test.ts`, `test/cli/great-guns-demo.test.ts`, and
   additions to the strike, laying, shot and frame tests.
8. **D7, the *Circe*.** Her class: a short search for the Thames class's sailing qualities, then
   her hull and rig (scaled from the Apollo if nothing is found), checked by the trials report;
   her guns.
   Settled before it was begun (2026-12-07, the user's answers; figures marked ESTIMATE are design
   figures):
   - **Names.** The class is `thames` (`src/ship/classes/thames.ts`); the ship is HMS *Circe*.
   - **Her people are raw,** so the exercise is very winnable: it is training. In `CrewSkill`
     her company's training and gunnery are 0.15, her captain's seamanship 0.6 and her master's
     0.5 (ESTIMATES). A capable captain, then, with a crew of lubbers. Raw, she clears for action in
     12 minutes (`every-order-understood.md`'s scale), and her crews reload slowly and shoot wide by
     the code that is built.
   - **The rumour: the game's first piece of the crew RPG.** When the sham fight's station opens,
     the second lieutenant comes to the captain with it. As the user put it: "Prime Seaman Flannery
     has reported that he was drinking with *Circe*'s crew last night, and learned they are all
     lubbers, sir. We should be able to outsail and outgun them if we're careful not to get too
     close and make it hard for them to miss." It is true here. It tells the player the winning
     answer: keep the range open. The second lieutenant is a new speaker; the line is a report, not
     a finding. Flannery becomes a named hand when `ships-company.md` is built, and later rumours may
     be false. The words come with D11, where the station's orders are written.
   - **Her sailing figures.** If the search finds none, her speed targets are the Apollo's scaled
     by the square root of the length ratio (127/145, about 6% slower, by Froude's law of
     comparison), with the same pointing limit (no closer-winded). Her sail areas are scaled from
     Steel's spar tables for a 32 (his 32 is 129 ft against her 127). Then `calibrate.ts` fits her
     coefficients to those targets, with a `thames` entry in its calibrations, and `npm run trials
     -- thames` reports her against them.
   - **Her sail table waits.** The master's table of sail (`src/trials/sail-tables/`) is needed:
     without it `judgeSail` measures each plan by a live trial (`measurePlan`), far too slow for
     her captain. But `the-con.md` (proposed) changes what the table holds, for the Apollo. Her
     table is generated once that work has landed. D7 coordinates with the session doing it, and
     does not generate it twice.
   - **Her guns** need no new kind: the long 12-pounder and the 24-pounder carronade are in
     `src/ship/guns.ts`. 26 long 12s on the upper deck with their sills at 7 ft; 8 carronades on the
     quarterdeck and 4 on the forecastle. A test checks her quarter bill against her complement of
     215.
   - **Her boats:** a list in the Apollo's manner, smaller (ESTIMATE); none in use.
   Built 2026-12-07 (all but her sail table): `src/ship/classes/thames.ts`, her hull and rig the
   Apollo's scaled (lengths by 127/145, heights by 0.9, canvas by 0.78) and then fitted by
   `calibrate.ts thames` to `THAMES_TARGETS` (every target met; windage at its lower bound);
   `RAW_CREW` in `src/ship/types.ts`; the search, addendum D7 of `docs/references/gunnery.md`
   (secondary sources give the class 9½ to 12 knots, nothing for one ship); tests
   `test/ship/thames.test.ts` (the class, the guns, the quarter bill: 30 hands left for the sails)
   and `test/trials/thames-calibration.test.ts`. Steel's spar tables for a 32 could not be read, so
   her canvas is scaled from the Apollo's instead.
9. **D8, the rulings (the damage model).** The damage tables; enforcing them in the groups' numbers, the sails, the
   spars, the rigging and the helm; repairs; lifted at the retreat; ruled beaten. The god view's
   damage panel and rulings log. Each ruling starts from a `ShotStruck` (D5); milestone 2 keeps
   this damage model for real shot and drops only the umpire's label (`roadmap.md`, step 7).
   Settled as it was begun (2026-12-07, the user's go-ahead for all of gunnery; ESTIMATES are design
   figures, kept in `src/orders/rulings.ts` for review):
   - **Whether it goes through.** A ball's depth into sound oak goes as its diameter and as its
     speed at the strike to the power 1.3: depth = 5.8 × diameter × (speed / 366 m/s)^1.3. Fitted
     between Robins (an 18-pounder at 1,200 ft/s, 34 inches of dry oak) and a 32-pounder's 42
     inches at 100 yards and 31½ at 400 (secondhand, the *Victory*'s figures); research addendum D8
     of `docs/references/gunnery.md`. It goes through if that depth reaches the oak's thickness
     along its path (the thickness over the cosine of the angle it strikes at, to 75 degrees).
   - **The oak's thickness (ESTIMATES, Steel not read):** an Apollo's side 0.42 m (16½ in), a
     Thames's 0.38 m (the three brigs' sides are thinner at the guns than at the wales since 2027-01-01,
     by a builder's contract: 0.21 m for the Albatross); the bulwarks of the quarterdeck and forecastle 0.12 m; her stern 0.10 m, its
     windows and light framing; her deck 0.10 m. A 12-pounder at a mile cannot pierce the Apollo's
     side: it lodges in it or falls back, the user's ball that bounces off, and does nothing.
     Grape and canister pierce nothing but bulwarks; above them each ball may strike a man.
   - **What a ball that goes through does,** each a chance drawn from the umpire's own stream (one
     for each ship): men out of action by splinters among the groups nearest the place struck, on
     average 2½ for a ball through her side, three times that along her deck if it rakes her, half
     below the water (a leak noted); a gun dismounted (0.35) if it enters within 1.5 m of that gun's
     port; the wheel shot away (0.15) by a ball through her stern or her quarterdeck abaft the
     mizzen.
   - **The rig:** each ball through a sail adds holes (0.03 of its area for round shot, 0.10 for bar
     or chain); at 0.35 it is ruled shot away, let fly and taken in. A ball passing through the rig
     cuts a brace or sheet of that mast's trim group by chance (0.10 round shot, 0.35 bar or chain).
     A mast struck is wounded by the ball's diameter over 0.6 m; wounded half through, its spars'
     strength falls with it; through, it is shot away as a spar carried away.
   - **Enforced:** men out leave their groups (gun crews reload slower, the sail-trimmers' share
     works the sails and braces slower); a dismounted gun is not fired again; a cut brace or sheet
     holds its yard or sail as it is; a wounded spar is weaker against the wind; without the wheel
     she steers by relieving tackles, the rudder moving at 0.4 of its rate.
   - **Repairs:** the boatswain's mates knot each cut brace or sheet in turn, three minutes each;
     relieving tackles are rigged in two minutes and the wheel is repaired in ten. Guns dismounted
     and spars wounded stay so for the exercise.
   - **Ruled beaten** with a third of her complement out of action, or half the guns of a
     broadside dismounted, or both steering and two trim groups gone.
   - **Lifted at the retreat:** "beat the retreat" lifts every ruling of notional shot.
   - **The words:** our umpire reports each step's rulings against us and what he makes of our
     fire on her; a shot that lodges is reported as such, so the player learns the range at which
     his shot does nothing.
   **As built (2026-12-07):** `src/orders/rulings.ts`, every figure above as a named constant there.
   `stepRulings` rules each `ShotStruck` on a ship and enforces every ruling each step; each ship's
   umpire draws from his own stream (`World.umpires`, seeded by `seedFor`, cloned with the world).
   The umpire gathers a broadside's rulings for ten seconds (`REPORT_S`) and reports them in one
   `Ruled` event; `RuledBeaten` when a ship is beaten. Found in the building: most of our
   18-pounder shot that "lodged" were ricochets and carronade balls at 100 to 190 m/s, so the words
   say "lodged without going through" and nothing about range. A mast wounded by shot and then
   carried away in the wind is restored at the retreat with every spar above it. Not built: the
   god view's damage panel and rulings log (D9's P6).
10. **D9, the opposing captain.** Temperament, tactics, his gunnery, striking. Planned in
    `the-opposing-captain.md` (steps P0 to P8, proposed 2026-12-07).
11. **D10, the officers.** The reports and findings of section 8.
    **As built (2026-12-07):** `src/orders/gun-reports.ts`, for our ship only, stepped after the
    rulings: `GunsBear` ("Starboard guns bear, sir", or that she bears on a side not run out; not
    said while firing as they bear on that side, nor again until she has been out of the arc a
    minute), `WillBear` (the first lieutenant's dead reckoning, two minutes ahead at most),
    `LaidOff` (firing over, or short, from the shot laid at the carriage's limit), `HerSailsLetFly`
    and `HerFireSlackens` (the officer of the watch). The master's two are findings he asks about
    (`lieutenant.ts`): `rake-coming` (due at once, proposing the turn that brings her abeam) and
    `heel-against` (proposing the next sail down the ladder). Two departures from the plan. "She
    bears" is measured against what the guns carry at full elevation, not `reachOf`'s aimed range
    (1,097 m for the Apollo): the guns fired as they bear reach her well beyond that, and the
    report came too late to use. And "Guns run out, sir" is now said once for each order, and
    again after ports awash, not after every round as the guns run out again; that was a fault
    found here. Not built: the first lieutenant's "Guns cast loose, sir" in the demo's words
    (clearing casts them loose already, every-order-understood.md O2).
12. **D11, the sham fight.** `engage`, judging, par, the stations on the board as part 3, the orders
    and letters, the demo test above.
    **As built (2026-12-07):** the exercise kind `engage` (`src/exercise/exercise.ts`), started by
    crossing the line either way, finished when she is ruled beaten, failed when we are or both
    ships have spent their powder; a foul within half a cable counted once until the range opens
    again. Par (`src/exercise/par.ts`): our ship commanded in the copy by a coded captain, eager and
    believing her "smart" (believing her raw lost one seed in four). The level `npm start
    sham-fight`; on the board, part 3 after the great guns at a mark: the *Circe* lies hove to at
    her berth all day, put back fresh whenever the fight is begun (`readyFor` in
    `src/exercise/trials.ts`); the Admiralty writes when part 3 is done. Her captain stands down
    (ceases fire, beats the retreat, heaves to) when either ship is ruled beaten or the exercise
    ends. The demo test plays seed 4 at two cables: the plan's order (she bears, then fire as they
    bear) runs over the hour on seeds 1, 2 and 5, because the master's keep-station from two miles
    takes 35 to 55 minutes to bring her into the arc (handoff log).
13. **D12, the words.** The gunnery orders read offline by the lexicon and as deck orders from D2
    on. Teaching Jev and Claude needs one paid re-record (decision 5).
    **As built (2026-12-07), the offline half:** every gunnery order was already read by the lexicon
    ("every order understood"). From Claude Code's games (`docs/review/claude-code-matches.md`):
    two orders joined by "and" alone ("wear and steer SE", "run out the starboard guns and fire as
    they bear") are read as a sequence when each part is an order the lexicon reads whole
    (`ordersJoinedByAnd` in `src/command/interpret.ts`); "and" inside one order ("three hundred and
    thirty") is left alone. **The paid half (2026-12-08):** the re-record that teaches Jev and Claude
    the gunnery orders was approved by the user and run once, with the con's two questions and
    laying aback's words (the handoff log's entry for it). Every gunnery line asked for is read
    right except "clear us away from her", which Jev took for opening the distance and was dropped;
    "two round shot to every gun" now reads as double shot. D12 is built.

## Decisions for the user

Approved 2026-12-06: the user took every recommendation (the first option of each).

1. **Keep the sham fight with umpires**, as the user proposed. The game says plainly that it is the
   Port Admiral's own experiment, with the 1789 sham fight off Plymouth as his precedent, red lead
   for the men ruled out of action, and sheets let fly for sails shot away. The alternative, closer
   to the period, has no umpires: each captain acts his own damage by a script, as in 1789, which
   makes a poor game because nothing the player does changes the result.
2. **The mark on the board:** recommended, yes. Part 3 of working up is the great guns at a mark,
   then the sham fight, so the captain learns his guns' ranges against a target that does not fire
   back. The alternative keeps the mark as a practice level off the board.
3. **The opponent:** recommended, a Thames-class 32 (12-pounders, 1804 to 1806), named HMS *Circe*.
   The alternatives in the research are the older Amazon class of 1771, or HMS *Druid* (1783), the
   12-pounder frigate Broke commanded before the *Shannon* and fitted with gun sights.
4. **Par for the fight:** recommended, the master and first lieutenant's own fight on the same seed,
   by the coded tactics. The alternative grades on the result and the damage alone, with no time.
5. **Jev and Claude:** recommended, teach them the gunnery orders in one paid re-record at D12,
   since gunnery is the heart of milestone 2. The alternative is the lexicon and deck orders only,
   as for the boat.
6. **Rulings lifted at the retreat:** recommended (nobody was hurt, and the ship is whole). Guns and
   spars "made good" overnight would come later, with the ship's stores.
7. **Half a cable as the closest approach**, as a rule of the exercise: recommended. The
   alternative lets the ships close to pistol shot, and treats any touch as a hard blow.
8. **The allowance:** ten rounds of blank a gun for the sham fight, three round shot a gun at the
   mark. A design figure, not a period one: the Regulations' monthly allowance would not fire one
   broadside.

## Decided here

- **Ragged fire** (the user's UAT, 2026-12-18, passed on by define-captain-chart-design: "The reload
  clock for each gun may be too synchronized. With fire as they bear set as the order, the guns should
  be loading and firing pretty distinctly. They still come in clusters deep into the gunnery"). Before,
  every gun of a kind loaded in exactly the same time, so guns fired together reloaded together for the
  whole action: in a test fight the thirteen upper-deck guns of a side fired in the same second, round
  after round. Now:
  - each load and each run-out takes its own time, a lognormal factor about the mean with a spread of
    0.17 (`ROUND_SPREAD` in `src/orders/guns.ts`). This is an ESTIMATE: we know of no period figure
    for how much one crew's rounds varied;
  - each gun captain is a little quicker or slower than the crew's mean for the whole action, up to a
    tenth either way (`CAPTAIN_SPREAD`, kept as `GunState.hand`);
  - both means are 1, so the mean round by the crew's skill is unchanged: about 120 s for an average
    crew at a long 18-pounder;
  - the draws come from the ship's own dice (`world.umpires["guns:<id>"]`), as fire.ts's do, so the
    world's own draws are not moved by them.

  So the first broadside goes within some fifteen seconds, and after three or four rounds the side's
  fire is spread over a minute or more (`test/orders/ragged-fire.test.ts`). The drill's own tests,
  which time a load or a run-out to the second, set `GunsState.steady`, which keeps every round at its
  mean; play never sets it. Measured:
  - the sham fight's par over seeds 1 to 8: mean 43.8 min, against 50.9 before. Single seeds moved
    both ways, by up to 20 minutes (seed 1 from 27.5 to 31.7, seed 4 from 63.7 to 48.0). The fight's
    time at one seed ranges from about 28 to 84 minutes, so eight seeds hold the mean only to about
    seven minutes either way;
  - the first command's demo scripts, in umpires' rulings and in real damage, and the sham fight's
    demo still win at their seeds;
  - the straight fight in real damage (`first-command-strategies.test.ts`) wins at five seeds in eight,
    as before, but at different seeds: 3, 4, 5, 7 and 8, against 1, 3, 4, 5 and 8. Its test moved to
    seed 3;
  - hits on Broke's cask by crew skill, over six seeds: raw 27, average 40, crack 46 (with every
    round at its mean: 27, 41 and 50). `shot.test.ts` now uses six seeds; three were too few to show
    the gap.

## Out of scope

Pitching (bow and stern chasers are not in this plan), the roll's effect on the sailing,
perception and fog of war (both ships know each other), real shot fired at a ship, real casualties
and the surgeon, fire and explosion, boarding and fouling, more than one opponent, the guns heating
with sustained fire (the Regulations warn of it after twenty rounds), training a broadside to a
bearing by Broke's deck compass, the gun crews' own skills and drill over days
(`ships-company.md`), gunsmoke hiding the target, the fall of shot and signals (`roadmap.md`), a burst gun or a powder accident, and
powder and shot as ship's stores beyond the day's issue.
