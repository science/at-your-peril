# Anchoring: lying at anchor, slipping the cable, springs and kedging (ticket T75)

**Status:** plan, waiting on the user's interview (questions at the end, sent to the main session
`define-captain-chart-design` on 2026-12-16). Nothing is built. The build waits for the answers and
for T74's sea floor (`the-coast.md`, the at-your-peril-21 worktree), which this plan reads.

The research is `docs/references/anchors.md`: the *Pelican*'s ground tackle, each evolution with its
hands and time, and the risks, from Steel, Lever, Falconer, Hutchinson and the ships' logs. This plan
uses its section 5 ("What the game takes") and does not repeat the sources.

## Why, and what the user decided

Mission 2, a particular service (`a-particular-service.md`), decided 9: "Anchoring is in this mission,
built with the coast in phase 1: lying off the cove, kedging off a shoal, slipping the cable in a
hurry." The roadmap's note "Anchors, anchoring and sea anchors" (2026-12-08) lists the ground tackle,
the evolutions and the risks, and asked for the research first.

What the mission needs, act by act:

- **Act 1, the landing:** the sloop comes to an anchor off the cove at dusk, or heaves to. She lies
  there while the boat goes in. If a coast-guard boat or a chasse-marée sights her, she may have to
  leave at once: slip the cable with a buoy on it, and perhaps come back for it.
- **Act 2, the week:** a raid on a battery. A ship lying at anchor with a spring on her cable keeps
  her broadside on the battery whatever the wind does (the Nile, Copenhagen, the Catalan coast).
- **Grounding** (T74): kedging off, with the stream anchor carried out in the launch and the ship
  hove up to it at the capstan. If the stream comes home in the sand, a bower carried out, and
  lightening, and the tide.
- **The lee shore:** a northerly blows into the bay. A sloop at anchor off the south or east shore
  in a rising northerly must veer cable, let go a second anchor, or slip and claw off.

## What the game has today

- **No depth and no bottom.** The sea is bottomless; T74 brings `depthAt`, `bottomAt`, `streamAt`
  and the ship aground.
- **Heaving to** (`orderManoeuvre(..., "heave-to")` in `src/crew/master.ts`): the only way to stop.
  It is not anchoring: she drifts to leeward at a knot or so.
- **The tow** (`src/orders/tow.ts`, `towing.md`): a hawser as a damped spring between two ships,
  pulling only when stretched, jerked by the sea at the waves' orbital speed, parting over its
  strength, its pull set on both ships before the sailing step (`ShipState.pulled`). The cable here
  is the same rope with the anchor at one end instead of a ship.
- **Boats as vessels** with a boat officer and duties (`src/orders/boat-officer.ts`): away, returning,
  lying to, in tow. The launch is in the *Pelican*'s list of boats but is not yet a boat that can be
  hoisted out (`src/ship/classes/albatross.ts`).
- **Work parties** (`src/orders/parties.ts`): men drawn from the guns, the sail trimmers or the
  watch for a job and released after. The capstan's men will be one.
- **Windage** of hull, spars and rigging is already a force in the sailing step (`src/sailing/step.ts`),
  so a ship with no sail set lies to the wind of herself.

## The target: a demo script (the acceptance test)

`test/cli/anchoring-demo.test.ts`, played through the REPL as a player would type it, at a fixed
seed, on a level of its own (`npm start anchorage`): the sloop off a cove of T74's coast, an hour
before dusk, the flood making, a moderate westerly that backs south-west and freshens to a near
gale after midnight. If T74's coast is not yet ready, the same script runs on a test sea floor
(a sloping sand bottom with a rock ledge), and moves to the real bay when it lands.

1. "Have the cables bent." The first lieutenant: the cables will be bent and the anchors cock-billed
   within a quarter of an hour. The master has already said, nearing the land, that he would like
   them bent.
2. "Where would you anchor, Mr Penhallow?" The master names a berth: so far off the cove, in 9
   fathoms, sand, with room to swing clear of the ledge at low water, and the reason.
3. "Come to an anchor there." The master takes her in under topsails, rounds to, lets go the best
   bower and veers to 50 fathoms. "Brought up in nine fathoms, sir, sand, with fifty fathoms
   veered." The god view shows the anchor, the cable, and her swinging circle over the depths at low
   water.
4. Time runs on to the turn of the tide. She swings to the ebb; the god view draws her round her
   anchor.
5. The wind freshens. The master: "She's riding hard, sir. I'd veer to the long service." "Veer to a
   hundred fathoms." Then, with the wind still rising: "She's driving, sir: the lead shows it." "Let
   go the small bower." She brings up.
6. A sail is sighted standing in from seaward (the level's chasse-marée). "Slip the cable." The
   first lieutenant: "A buoy on the cable's end, aye aye, sir." Both cables run out with their buoys;
   she casts to starboard on a spring and makes sail. The status shows two bowers slipped and buoyed.
7. In the morning, calm: "Recover the best bower." The cutter finds the buoy, the ship is warped up
   to it, the cable is hove in and the anchor catted. (The small bower is left, to be picked up
   another time, or written off.)
8. Kedging, on the test bank: she touches on a falling tide in the level's second part. "Carry out
   the stream anchor astern." The launch is hoisted out, lays the stream a hundred fathoms off, and
   the capstan heaves. The stream comes home in the sand; "Carry out the small bower." She comes off
   on the flood, as T74's grounding decides.

A second, shorter script tests the spring: anchored off a battery (a mark, until phase 3's batteries
exist), "anchor with a spring" and "heave on the spring" bring her broadside to bear and keep it there
as the wind shifts.

## The model

### M1. Every pull on a ship, not one

`ShipState.pulled` is one force today. A ship may ride to an anchor while a consort tows her (the
*Diamond* at Saint-Marcouf), lie to a bower and a spring at once, or kedge while aground. It becomes
`ShipState.pulls: Pull[]`, each a force and the point of the ship it acts at, summed in the sailing
step. The tow pushes its pull to the list. Agreed with T74 (2026-12-16): this plan makes the change,
T74's plan does not touch it, and T74's grounding reads the sum of every pull on her. A refactor that
changes nothing in the game: the golden hashes are unchanged.

### M2. The ground tackle

A class gains `groundTackle`: its anchors (id, kind `bower` | `sheet` | `stream` | `kedge`, weight),
its cables (circumference, length, strength) and how they are shared out, and its capstan's bars.
The *Pelican* (research note, section 5): best bower, small bower and sheet of 24 cwt; a stream of 7½
cwt; a kedge of 3½ cwt; five 13½-inch cables of 100 fathoms, two spliced on each bower and one on the
sheet; a stream cablet of 120 fathoms; a kedge hawser of 120 fathoms. Other classes by Steel's table at
their tonnage: the Apollo frigate, the gun-brig, the lugger, the chasse-marée and the cutter, so any
ship can anchor.

Each ship carries the state of her own: for each anchor where it is (`stowed`, `cock-billed` and ready,
`down` at a point, `weighing`, `catted`, `slipped` with its buoy at a point, `lost`), and for each
cable whether it is bent and how much is out. At sea the cables are unbent (Lever: bent "when Land is
expected to be made").

### M3. The cable

A rope from the hawse (the bow) to the anchor, or from a quarter port for a spring, as in the tow:

- **A spring with sag.** It pulls only when the distance from hawse to anchor nears the scope. Its
  stiffness is its strength over the stretch at which it parts, as the tow's is. Its sag is small (a
  soaked hemp cable weighs about 3 kg a metre in water), so the model keeps the tow's shape and adds
  the catenary only as the angle at which the cable leaves the bottom: with plenty of scope the pull
  at the anchor is along the ground; short, it lifts the anchor's shank.
- **Snatching in a sea.** The waves surge the ship against her cable as they surge a tow
  (`stepTows`), and the damping turns that into snatches of tension. A long scope is softer: the
  stretch is spread over more rope. This is why "veer to the long service" eases her.
- **Parting** when the tension passes its strength: about 30 tons new for a bower cable, drawn a
  little either way when it is bent. Chafe at the hawse, and on a rock bottom, wears its strength away
  with time under strain; veering a fathom or two ("freshening the hawse") moves the wear. All
  ESTIMATES.
- **Veering** is quick (a few hands at the stoppers); **heaving in** is the capstan's work (M6).

### M4. The anchor and the bottom

- **It lies at a point** on the bottom where it was let go, read from `depthAt` and `bottomAt`.
- **It bites** as cable is veered and the strain comes on: a minute or two of drag along the bottom
  before it holds, as the books say ("veering away the cable, to give it time to settle in the
  ground").
- **Its holding** is its weight times a factor for the bottom's kind, times a factor for the angle of
  the pull (full when the cable leaves the bottom flat, falling to nothing when it lifts the shank).
  The factors are ESTIMATES (the sources rank only rock and soft ooze, both bad): firm sand and mud the
  best, about five times its weight; shell and gravel less; rock about one; `unknown` as sand. A 24 cwt
  bower on sand holds about 6 tonnes, which a moderate gale on her hull and spars will overcome. The
  kedge holds under one tonne.
- **It comes home** when the pull exceeds its holding: it drags toward the ship at a slow rate while
  the pull lasts, and may bite again (likelier on good ground, as the dice fall). On rock it may hook
  fast instead and refuse to weigh.
- **A foul anchor.** When she swings over her anchor with a slack cable (the wind dropping, the turn of
  the tide) there is a small chance, by the seeded dice, that the cable takes a turn round the stock or
  fluke. A foul anchor holds poorly and may come up foul when weighed, which takes longer. The officer
  of the watch sheers her at slack water (Lever) and so keeps the chance small unless the captain
  overrides him.

### M5. Riding at anchor

The ship is stepped as always, with the cable's pull at the hawse among her pulls. With no sail set,
the wind on her hull and spars and the tide's stream (`streamAt`) lay her downwind and down-tide of
her anchor, and she swings as they change. Nothing new is needed in the sailing step but M1. The
master checks her **swinging circle**: the scope's circle round the anchor, against `depthAt` at the
lowest water of the coming tide (T74's `tideHeight`), so that she cannot swing onto a shoal or dry out
in the night.

### M6. The work: who does it and how long it takes

Each evolution is a task for a party drawn by `parties.ts`, with times from the research note
(section 5; ESTIMATES where it says so). For the *Pelican*:

- **Bending a cable:** about ten men, ten minutes for a bower, more for the sheet (got over the side by
  tackles first).
- **Letting go:** seconds once cock-billed, the cable bent and a range of it on deck.
- **Coming to an anchor**, the master's evolution: shorten to topsails and head sails, stand in, round
  to two ships' lengths short of the berth, clew up, a topsail aback, let go when she has sternway, veer
  to the scope, stopper and bitt; five to ten minutes, then the topmen furl.
- **Veering:** a few men at the stoppers, as fast as the strain will let it run (a fathom every few
  seconds).
- **Heaving in, at the capstan:** 30 to 40 men at the bars and about ten at the nippers, stoppers and
  tier, at about 2 fathoms a minute in fair weather, slower against a strain, quicker with sail
  helping. The capstan stops while the topsails are loosed (the same men).
- **Weighing:** heave short, loose and set topsails, heave until up and down and a-weigh (she falls off
  the way the yards are braced), cat and fish in five minutes. About half an hour from 50 fathoms out.
- **Slipping:** a buoy bent to the cable's end, the clinch cast off, the cable run out: about a minute.
  With a slip-rope (a spring) prepared, she casts the way wanted. **Cutting:** at once; the anchor
  keeps its own buoy.
- **A spring:** rigged with the anchor before letting go, no delay; rigged afterwards with a boat, a
  quarter to half an hour. Hove on at the capstan, veered from the stoppers.
- **Kedging and warping** (M7).

The men drawn come off the sail trimmers or the watch, as other parties do, and the first lieutenant
says so if the guns are manned. At quarters the capstan's men come off the guns.

### M7. Kedging, warping and getting off

- **The boat.** The kedge goes in a cutter, the stream in the launch (hoisted out from the booms by the
  yard and stay tackles, about a quarter of an hour, ESTIMATE). A bower is carried out only by the
  launch, slung under her stern, in smooth water (Luce; Boyd). The boat officer's new duty is
  `laying-out`: pull to the point given, paying out the hawser, drop the anchor and its buoy, report.
- **Heaving up to it.** The hawser is a cable like any other (M3), led in at a quarter port or the
  hawse, and the capstan heaves on it (M6). The ship moves when the pull beats her resistance; in still
  water a few hundred yards an hour with two kedges laid by turns.
- **Getting off.** Aground, the pull goes into T74's grounding through her pulls (M1), and T74's code
  (its `heaveOff` or the like, one function on its side) decides whether she moves. Ours decides
  whether the anchor holds. In sand the stream often comes home, as in the logs, and a bower is then
  carried out. Lightening (starting the water, shot and stores into a boat, the guns) changes her
  draught and is T74's; the orders for it may come from either plan, agreed when both are written.

### M8. Other ships at anchor

The model is any vessel's. French coasters and chasse-marées can be placed at anchor in a level, and a
prize can be brought to an anchor by her prize master. The coded captains anchoring and weighing of
their own accord is later work; at first other ships anchor only as a level places them.

## The orders, each through the parser

One deck intent, `anchor`, in `DeckIntent` (`src/orders/directive.ts`), as `tow` is, with a closed
`what` and its fields; a lexicon frame for each; fixture groups with trap lines; a Jev verb and a model
kind for each closed value, queued in `docs/review/rerecord-queue.md` for the next paid re-record:

- **`bend`**: "have the cables bent", "bend the cables", "get the anchors ready", "cock-bill the best
  bower". Which cable, if named.
- **`come-to`**: "come to an anchor", "anchor here", "anchor off the cove in nine fathoms", "bring her
  to an anchor there". The master's evolution; a place, a depth or a mark if given, else where he
  advises. `spring: true` for "anchor with a spring".
- **`let-go`**: "let go the anchor", "let go the small bower". At once, where she is, by the captain's
  word.
- **`veer`** and **`heave-in`**: "veer to sixty fathoms", "veer to the long service", "give her more
  cable", "heave in to a short stay".
- **`weigh`**: "weigh anchor", "up anchor", "get under way" (at anchor; today's "get her under way"
  stays the master's order when she is not anchored).
- **`slip`** and **`cut`**: "slip the cable", "slip and buoy it", "cut the cable", "cut and run".
- **`spring`**: "put a spring on the cable", "heave on the spring", "bring her broadside to bear on the
  battery".
- **`kedge`**: "carry out the kedge", "lay out the stream anchor astern", "warp her ahead", "kedge her
  off", with the anchor, the boat and the direction or the point if named.
- **`recover`**: "recover the anchor", "pick up the buoyed cable".

Questions, as `ask` subjects in the lexicon (their Jev verbs and model kinds queued with the rest):
"how much cable is out?", "what is the bottom?", "is she holding?", "how long to weigh?", "where would
you anchor?" The master answers the berth and the bottom; the first lieutenant the time to weigh.

Help: a topic `help anchor`, and a page `docs/player/anchoring.md`, regenerated into
`docs/player/commands.md`.

## The officers' part

- **The master** (pilotage is his):
  - Nearing the land, he asks to have the cables bent, once.
  - Asked where to anchor, he names a berth: depth (five to fifteen fathoms), the bottom's kind, room
    to swing clear of shoal water at the lowest of the night's tide, and shelter from the wind. His
    knowledge of the coast (`a-particular-service.md`: his skill, the chart's errors) decides how good
    the berth he names is.
  - Ordered to anchor in a bad berth (on rock, too deep, too shallow at low water, a lee shore with the
    glass falling), he says so once, as he warns of dangers on the course today (`first-lieutenant.md`,
    the coded rule for raising a matter again).
  - Brought up, he reports the depth, the bottom and the scope.
  - At anchor he keeps the anchor watch: the lead over the side, the bearings taken on anchoring. He
    reports "riding hard" (the tension near the cable's working limit) with his advice to veer, and
    "she's driving" (the anchor moving) with his advice: veer, a second anchor, or slip.
- **The first lieutenant** (the hands are his):
  - He answers the work with its time: "The cables will be bent within a quarter of an hour, sir."
    Asked, he says how long it would take to weigh.
  - With an enemy sail sighted while at anchor, he offers to slip ("Shall I slip and buoy the cable,
    sir? We'd be half an hour weighing"), once.
  - Anchoring off a battery or an enemy, he offers a spring.
  - Aground, he offers to carry out the stream anchor; the master advises the direction (the deep
    water, the way she went on).

## What the player reads

Lines in the officers' voices (`period-language.md`), for example: "Brought up in nine fathoms, sir,
fine sand, with fifty fathoms veered." "She's riding hard, sir." "She's driving, sir: the lead shows
it." "The anchor's a-weigh, sir." "Cable slipped and buoyed, sir." "The stream anchor has come home,
sir." `status` adds what she is riding to and the scope, or the anchors slipped and buoyed. Dragging
and parting stop the game under the normal auto-pause; "riding hard" does not.

## The god view

The anchor at its point, the cable from the hawse coloured by tension as the tow line is, the
swinging circle with the depth at low water under it, a dragging anchor's track, buoys of slipped
anchors, springs, and a boat laying out an anchor with the hawser paid out behind her. The panel lists
the ground tackle and where each anchor is. The captain's view (`/pov`) shows only what the deck would
see: the buoys, the cable at the bow, the boat.

## Work breakdown, test-first

Each step lands green; the game is unchanged by A0 and A1.

- **A0. Pulls as a list** (M1): `ShipState.pulls`, the tow ported to it. Golden hashes unchanged.
- **A1. The ground tackle** (M2): the class data for every class, the per-ship state, the cables
  unbent at sea. A test sea floor for the tests (flat sand, a slope, a rock ledge) behind T74's
  `depthAt` and `bottomAt`, replaced by T74's when it lands.
- **A2. The cable and the anchor** (M3, M4): let go at a point, riding, holding by the bottom and
  the angle, coming home, parting in a sea, chafe. Tests on the test floor: she brings up on sand and
  drags on soft mud in the same wind; a short scope drags where a long one holds; a sea snatches a
  short cable to parting.
- **A3. Riding and swinging** (M5): she lies to wind and stream and swings at the turn of the tide;
  the swinging circle against the lowest water.
- **A4. The work** (M6): bending, letting go, veering, the capstan party heaving in, weighing with
  sail, catting; times within the research note's ranges.
- **A5. Coming to an anchor** (M6): the master's evolution at a berth.
- **A6. Slipping, cutting and recovering**: the buoy, the cast, the recovery by boat and warp.
- **A7. The spring**: rigged before or after, hove and veered; the broadside kept on a mark as the
  wind shifts.
- **A8. Kedging and getting off** (M7): the launch as a boat, `laying-out`, heaving up to a kedge;
  aground, through T74's grounding.
- **A9. The officers** (the master's berth, warnings and anchor watch; the first lieutenant's offers).
- **A10. The words**: the intent, the lexicon, the fixtures, the queued Jev verbs and model kinds, the
  help and the player guide.
- **A11. The god view** and the captain's view.
- **A12. The demo**: the level `anchorage` and `test/cli/anchoring-demo.test.ts`.

## Decided here (for the user to overrule)

1. **The *Pelican* carries no spare anchor**: three heavy anchors, a stream and a kedge, by Steel's
   anchor table. His rigging table would give her a fourth.
2. **The cables are hemp**, 100 fathoms each, two spliced on each bower. No chain, which came in after
   1808.
3. **Holding by the bottom's kind** follows modern practice, as the period sources do not rank them:
   sand and firm mud best, shell and gravel less, rock worst and chafing. T74's six kinds (mud, sand,
   shell, gravel, rock, unknown) are enough; `unknown` holds as sand.
4. **Mooring with two anchors, clearing a foul hawse, backing an anchor, anchoring by the stern,
   club-hauling and the sea anchor are left for later.** Mission 2 needs a single anchor, a second let
   go when she drives, a spring, slipping and kedging. No King's ship in the logs rode to a sea anchor,
   and lying to under storm canvas is built.
5. **The anchor watch is the master's**, with no men drawn: in the period it was a few of the watch.
6. **Other ships anchor only as a level places them** at first; the coded captains do not anchor or
   weigh of their own accord.

## Questions for the user

Sent to the main session for the interview, the ones that change the build first:

1. **Who brings her to an anchor?** (a) The master, as a whole evolution on the captain's order
   ("come to an anchor there"), as he heaves to today; the captain can still "let go the anchor" at
   any moment himself. (b) The captain, step by step (shorten sail, round to, let go, veer). The plan
   takes (a).
2. **Real times?** Weighing takes about half an hour, kedging off a shoal hours, as the period's did.
   (a) Real times, with time compression to pass them. (b) Shortened for play. The plan takes (a):
   the half hour is what makes slipping a real choice.
3. **Chance at anchor.** (a) Seeded dice for the anchor biting, coming home, a foul anchor and a cable
   parting, all small on good ground with a long scope, as the period's risks were. (b) No dice: the
   same berth and weather always give the same result. The plan takes (a).
4. **What a lost anchor costs.** An anchor cut or slipped and not recovered is gone for the rest of the
   mission. Should it also be charged in the career, among the sloop's fittings and the captain's
   accounts (T73's career frame)? The plan takes: gone for the mission, and noted in the career for the
   letters to mention, with no charge in money.
5. **The launch.** Kedging needs the launch as a boat that can be hoisted out (a quarter of an hour by
   the yard and stay tackles) and carry the stream anchor. A bower too, slung under her stern, in
   smooth water only? The plan takes yes, in smooth water only.
6. **Cables bent at sea.** At sea the cables are unbent, and bending them takes a party a quarter of an
   hour. (a) The player must have them bent, with the master asking when the land is near, as the
   period did. (b) They are always bent in a coast level. The plan takes (a).
