# Anchoring: lying at anchor, slipping the cable, springs and kedging (ticket T75)

**Status:** plan, the user's answers given (interview of 2026-12-16, kept under T75 in `tickets.md`;
"The user's answers" at the end). Nothing is built. The build waits for T74's sea floor
(`the-coast.md`, the at-your-peril-21 worktree), which this plan reads.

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
  strength, its pull set on both ships before the sailing step (`ShipState.pulls` since A0). The cable here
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
2. "What would you want to anchor in, Mr Penhallow?" The master advises on the ground and the depth:
   nine or ten fathoms, sand, and room to swing clear of the ledge at low water; we are in fifteen
   over rock here, and the sand lies further in. He does not choose the spot: the captain does.
3. "Anchor in nine fathoms." The master stands on her heading under topsails with the lead going, rounds
   to when it gives nine, lets go the best bower and veers to 50 fathoms. "Brought up in nine fathoms,
   sir, sand, with fifty fathoms veered." The god view shows the anchor, the cable, and her swinging
   circle over the depths at low water.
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

**Built (A0, 2026-12-16).** `ShipState.pulled` was one force. A ship may ride to an anchor while a consort tows her (the
*Diamond* at Saint-Marcouf), lie to a bower and a spring at once, or kedge while aground. It becomes
`ShipState.pulls: Pull[]`, each a force and the point of the ship it acts at, summed in the sailing
step. The tow pushes its pull to the list. Agreed with T74 (2026-12-16): this plan makes the change,
T74's plan does not touch it, and T74's grounding reads the sum of every pull on her. A refactor that
changes nothing in the game: the golden hashes are unchanged. As built: `Pull` (`from`: tow, cable, spring or
hawser; force and point) in `src/ship/types.ts`; `clearPulls`, `addPull`, `dropPulls` and `pullSum` (the sum
for T74's grounding) in `src/orders/pulls.ts`; `stepWorld` clears them once before the tows are stepped.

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
expected to be made"); the player has them bent, and the master asks for it when land is near (the
user, 2026-12-16). An anchor ordered let go on an unbent cable is answered: the cable is not bent, and
how long bending it will take.

A lost anchor is gone for the rest of the mission, and noted in the career (M9).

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
- **The dice** (the user, 2026-12-16): seeded dice for the anchor biting, coming home, fouling and the
  cable parting, but effectively none on sand with a long scope. Each chance is scaled by the bottom
  (sand and firm mud near nothing, rock the most) and by the scope (five times the depth or more near
  nothing on good ground). The tests prove a 24 cwt bower on sand at seven times the depth never drags
  or fouls over many seeds in a moderate gale.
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

### M9. A lost anchor in the career

The user (2026-12-16): a lost anchor is charged only if it was lost by negligence, and only as the
period judged it; whoever judges it in port knows the captain's friends and enemies; the loss is noted
in the career either way. The period's custom is in the research note (section 3, "A lost anchor: the
accounts, and who paid"): the boatswain's expense book, vouched by the captain and master, passes an
anchor slipped or cut of necessity; a loss by the captain's neglect is made good from his pay, as the
Admiralty and the Navy Board judge.

- **During the mission** each anchor that ends `slipped` and not recovered, cut, or lost with a parted
  cable is written with its circumstances, from what the game knows at that moment: an enemy in sight
  or firing, the wind's force and whether she lay on a lee shore, the cable parting under strain, the
  master's warnings that went unheeded (a rock bottom, a short scope he advised against), whether the
  buoy was passed, and whether it could have been weighed in the time there was.
- **Necessity** (an enemy in sight or firing, a gale on a lee shore, a cable parted in a sea at the scope
  the master advised): expended, no charge.
- **Neglect** (let go on rock against the master's word, a short scope in a rising wind against his
  advice, slipped with no enemy and no weather when there was time to weigh, the buoy not passed): the
  loss goes to the judgement when the mission closes. The judge is the Navy Board, at the paying of the
  ship, and above it the Admiralty. The judgement reads the career (`the-career-frame.md`, T73): the
  captain's standing, and the people ashore with their regard and their place (a Lord of the Admiralty
  who is his father's friend lets it pass; a flag officer who holds a grudge presses it). A charge is the
  anchor's value stopped from his pay, set against `money` in the career; a letter from the Navy Board
  says so in the period's words. The values and the weights are ESTIMATES set at the build.
- **The boatswain** has the anchors in his charge, and his own pay waits on the accounts passing; the
  career's boatswain (`Person`, role `boatswain`) may think the less of a captain whose neglect puts his
  accounts in question (a small change of regard, the career frame's to agree).
- **Either way** the career notes the loss, for the letters and the papers to mention.

The function's name, its inputs and where it runs (at the mission's close, with T73's outcome) are
agreed with the career-frame worktree before A13 is built.

## The orders, each through the parser

One deck intent, `anchor`, in `DeckIntent` (`src/orders/directive.ts`), as `tow` is, with a closed
`what` and its fields; a lexicon frame for each; fixture groups with trap lines; a Jev verb and a model
kind for each closed value, queued in `docs/review/rerecord-queue.md` for the next paid re-record:

- **`bend`**: "have the cables bent", "bend the cables", "get the anchors ready", "cock-bill the best
  bower". Which cable, if named.
- **`come-to`**: "come to an anchor", "anchor here", "anchor in nine fathoms", "come to in nine
  fathoms". The captain chooses the spot (the user, 2026-12-16): here, where she is, or, given a depth,
  where the lead first gives it on her present heading. The master does the work at that spot (M6). No
  mark or point is read: "come to an anchor there", pointing at the chart, waits for the chart below
  (`captains-chart.md`, the backlog). `spring: true` for "anchor with a spring".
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
"how much cable is out?", "what is the bottom?", "how much water have we?", "is she holding?", "how long
to weigh?", "what would you anchor in?" The master answers the ground and the depth, here and what the
chart and the lead show ahead; he names no spot. The first lieutenant answers the time to weigh.

Help: a topic `help anchor`, and a page `docs/player/anchoring.md`, regenerated into
`docs/player/commands.md`.

## The officers' part

- **The master** (pilotage is his):
  - Nearing the land, he asks to have the cables bent, once.
  - Asked, he advises on the ground and the depth: what is under her now by the lead and the chart, what
    depth and bottom he would want (five to fifteen fathoms, sand or firm mud), and room to swing clear of
    shoal water at the lowest of the night's tide. He names no spot: the captain chooses it (the user,
    2026-12-16). His knowledge of the coast (`a-particular-service.md`: his skill, the chart's errors)
    decides how good his advice is.
  - Ordered to anchor where it is bad (on rock, too deep, too shallow at low water, a lee shore with the
    glass falling), he says so once, as he warns of dangers on the course today (`first-lieutenant.md`,
    the coded rule for raising a matter again). His warning is written with the anchor, for M9.
  - Losing ground on a lee shore under sail (T100), he offers to bring her to an anchor while there is room under her
    lee to veer the cable and let it bite; too close in for that, he says letting go won't hold her and clawing off is
    the only course. He never lets go of his own accord (Decided here 30).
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
- **A5. Coming to an anchor** (M6): the master's evolution at the captain's spot, here or at a depth on
  her heading. Built (`comeTo`).
- **A6. Slipping, cutting and recovering**: the buoy, the cast, the recovery by boat and warp. Built (`slip`, `cut`, `recover`).
- **A7. The spring**: rigged before or after, hove and veered; the broadside kept on a mark as the
  wind shifts. Built (`rigSpring`, `heaveSpring`, `bearOn`).
- **A8. Kedging and getting off** (M7): the launch as a boat, `laying-out`, heaving up to a kedge;
  aground, through T74's grounding. A8a built (`layOut`, `leadOf`, the cable led in at a stern port); A8b,
  the launch as a boat vessel (Decided here 23 and 24): built, a boat in the world that rows the anchors out.
- **A9. The officers** (the master's advice on the ground, his warnings and anchor watch; the first
  lieutenant's offers). Split in two (Decided here, 12). A9a built (`src/orders/anchor-watch.ts`): the anchor
  watch, riding hard and driving, each with his advice (veer to the long service, else let go another anchor
  ready); the first lieutenant's offer of the stream anchor when she is fast aground; the officers silent on
  her sail at anchor and aground. A9b built: the master asks to bend the cables in soundings, and warns of rock
  when he lets go or comes to; at anchor the first lieutenant offers to slip with an enemy in sight, and a
  spring with a battery bearing on her (Decided here, 13).
- **A10. The words**: the intent, the lexicon, the fixtures, the queued Jev verbs and model kinds, the
  help and the player guide.
  A10a built: the orders on deck (`anchor` in `DeckIntent`, `readAnchor`, 22 fixture groups, `anchorAnswer` in
  `src/cli/anchor-deck.ts`, queued for the re-record), `help anchor` and `docs/player/anchoring.md`. A10b built:
  the ask subject `anchor` ("how is she riding?", "is she holding?", "how much cable have we out?", answered by
  `ridingAnswer`; fixture group `ask-anchor`, queued), and "get her under way" at anchor weighing every anchor
  down first (`weighThen`, `Vessel.afterWeigh`), the orders given when the last is a-weigh. "How much water have
  we?" is T74's `depth`.
- **A11. The god view** and the captain's view. The god view built: `ShipFrame.anchors` (`AnchorFrame`, built by
  `anchorFrames` in `src/inspect/frame.ts`, absent when no anchor is in use), drawn by `drawAnchors` in
  `tools/viz/src/render.ts` with its label from `anchorText` (`tools/viz/src/words.ts`): the anchor, the cable
  coloured by strain as the tow line is (grey not bitten, amber dragging), the swinging circle, the spring, the
  boat's run laying one out, and a buoy. Since 2026-12-17: a dragging anchor's track, dashed amber from where it
  began to slide (`AnchorState.dragFrom`, `AnchorFrame.dragFrom`), and the panel "Ground tackle" listing each anchor
  in use with its spring and the work at it (`tackleLines`, `tools/viz/src/words.ts`); and the least water in the
  swinging circle at the next low water, marked where it is and red where she would touch (`AnchorFrame.low`, the
  master's `swingRoom` worked out once a game minute or when the anchor or its scope moves, `lowWaterText`). The
  captain's view built 2026-12-17 (the coordinator's order; the user plays from the deck and the chart), from what
  he knows, never the truth: `PovFrame.anchors` (`anchorsSeen`, `src/present/anchors-seen.ts`) gives the slate's
  lines (riding to which anchors, the cable veered and the scope as times the depth, "riding hard" once the master's
  finding is due and "driving" once told; slipped and buoyed; laid out or being laid out) and the deck's gear (each
  cable's bearing from the hawse or stern port, the cable out and the depth; a slipped cable's buoy; the spot ordered
  and the launch's id), drawn by `AnchorGear` (`tools/deck/src/anchors3d.ts`). On the chart, `ChartFrame.anchors`
  (`chartAnchors`, `src/present/chart-anchors.ts`): each anchor where the master pencilled it as it went down
  (`AnchorState.pencilled`: his reckoning of her and the anchor's offset as seen; it stays put if she drags), the
  swinging circle and the least water in it at the coming low water by the chart and the tables (`swingRoom` about
  the pencilled point), drawn in pencil by `drawAnchors` in `tools/deck/src/chart-view.ts`, not the eraser's.
- **A12. The demo**: the level `anchorage` and `test/cli/anchoring-demo.test.ts`. Built on the fixture bay
  (`src/cli/anchorage-level.ts`, Decided here 14): the master asks to bend the cables, she anchors in nine fathoms,
  rides hard in the gale and veers to the long service, lets go the small bower, and slips both cables, buoyed,
  when a French chasse-marée comes in sight. Not in the demo: the recovery the next morning, kedging off the bank
  and the spring off a battery, each tested on its own (slip, kedge and spring tests in `test/anchoring/`).
- **A13. A lost anchor in the career** (M9): each loss written with its circumstances; necessity or
  neglect; the judgement by standing and the people ashore; the charge and the Navy Board's letter. The first
  half is built (Decided here 16, `test/anchoring/loss.test.ts`). A13b, the survey in port, is built as a rule
  (Decided here 18, `test/exercise/anchor-survey.test.ts`); the scene that tells it and the charge's cost wait for
  the career frame.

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
7. **Every class's tackle by one rule** (A1, `steelTackle` in `src/ship/ground-tackle.ts`): three heavy
   anchors of 6½ cwt for every hundred tons burthen (Steel's 300- and 400-ton columns); from 300 tons a
   stream and a kedge, two cables spliced on each bower; from 100 tons a kedge and no stream; a coaster
   under 100 tons two bowers and a kedge. Cables by the square root of the anchor's weight from the
   *Pelican*'s 13½ inches, so a cable's strength keeps step with what its anchor holds; a new cable breaks
   at its girth squared over six, in tons (30 tons for 13½ inches). The French gun-brig is taken at 180
   tons. All ESTIMATES past Steel's columns.
8. **What holds her and what drives her** (A2, `src/orders/anchors.ts`). The hold is the anchor's weight
   times 5 on sand, mud and unknown ground, 3.5 on shell, 3 on gravel, 1 on rock, times a share for the
   cable's angle at the bottom that falls as (angle / 25°)^1.5. The anchor holds against the tension
   averaged over ten seconds, and the cable parts on the tension at each moment, so a sea's snatch can
   part a cable without dragging the anchor. The slack cable pulls by its sag (a hemp cable of 3 kg a
   metre, the hanging rope's formula), which is what makes a long scope soft. The sailing step's
   calibrated windage is small for a ship lying head to wind (an area of 15 for the sloop), so a ship with
   an anchor down also feels the sea's steady drift: half the water's weight times the wave's half-height
   squared times her beam times 0.15 (about 9 kN in a 2 m sea, 30 in 4 m, 70 in 6 m). Under way nothing
   changes. Riding head to sea she puts half the sea's surge on her cable. So, on sand at seven times the
   depth, one bower holds the sloop through force 6 on every seed and is at its limit in force 7; in a gale
   she drives, and wants a second anchor or the long service. Three times the depth drags in force 5.
   Chafe takes a tenth of a cable's strength for each hour at full strain, and a twentieth an hour more on
   rock. All ESTIMATES.
9. **A foul anchor** (A3): each time she swings right over her anchor with the cable slack (a change of her
   lie of more than 120° across a slack spell), a 1 in 100 chance by the seeded dice that the cable takes a
   turn round it, the officer of the watch sheering her clear at slack water. A foul anchor holds 0.3 of its
   hold, and when weighed comes up foul and takes ten minutes more at the cathead. The captain cannot yet
   tell the watch not to sheer her.
10. **Laying out is timed work for now** (A8a; the coordinator, 2026-12-16): hoisting out (the launch 15
    minutes, a cutter 10) and the pull to the spot laden (0.6 and 0.9 m/s; a bower slung under the launch's
    stern 0.35 m/s, in seas of 0.6 m or less). The launch as a boat vessel with a `laying-out` duty, seen in
    the god view, is A8b. All ESTIMATES.
11. **Getting off: the holding figures stand** (the coordinator's question and T74's arithmetic,
    2026-12-16). No period source gives a holding ratio or ranks sand against other ground; the logs show
    the stream or kedge carried out first often coming home in sand, and ships got off by a heavier anchor,
    lightening and the tide (the research note, 2.8). Sand holds 5 times the anchor's weight and creeps
    from 0.6 of that: about 11 kN sustained for the sloop's stream, 5 for her kedge, 35 for a bower, the low
    end of modern figures for a stocked anchor (3 to 6 times). Raising them would also stop a bower driving
    in a gale (8). With T74's grounding (the-coast.md, "Decided here") and its lightening, on sand at the
    forefoot: the stream with her water started frees her from about 27 cm, with the carronades over too
    about 34; the kedge so about 31; a bower at the full capstan with everything about 43. Measured here:
    lacking 0.1 m the stream comes home about 100 m while she inches 6 m, and a bower heaves her off in six
    minutes; lacking 0.3 m the capstan stalls at 28 kN on a bower until the flood makes 0.2 m.
12. **The officers in two steps, and how the master judges the strain** (A9a, 2026-12-17). A9a is the anchor
    watch and the stream anchor offered aground, as findings (`riding-hard`, `anchor-driving`,
    `stream-offered`) whose proposal is an order at the anchors (`OrderSpec` kind `anchor`, answered yes as the
    order on deck). A9b is the rest. Riding hard is the cable's strain over five minutes past 0.45 of what the
    anchor holds, and stands until it falls below 0.36: the ten-second mean wanders by a quarter as she yaws.
    The frigate in sand at five times the depth measures 0.28 in force 5 and 0.54 in force 6 (riding hard, as
    coming to veers seven times the depth from 21 knots), and drives in force 7 at that scope. Driving is an
    anchor slid 20 m since it last held. Aground, the offer is made a minute after she touched, astern unless
    she touched with her heel. All ESTIMATES.
13. **A9b's thresholds** (2026-12-17). "Nearing land" is in soundings, charted depth under 20 fathoms, with no
    bower's cable bent: the master asks once. Rock is the only bottom he warns of, in his answer to the order
    (a warning, not a question). An enemy is a vessel of another nation in her book of what is in sight
    (`enemyInSight`): the first lieutenant offers to slip, the danger that matters most. A battery within 2500 m
    that can be served and bears on her, with no spring on the cable: he offers one. An enemy ship lying at
    anchor would want a spring rather than a slip; that waits for a fight at anchor. All ESTIMATES.
    **Since 2026-12-28** he does not offer to slip for one at anchor within gun-shot, but the spring only; the captain may still
    order "slip the cable", as the demo script does (`scripts/yes-man.ts`: slipped for the chasse-marée and told to go after her, two of three ships took the ground).
14. **The anchorage level** (A12, 2026-12-17). The fixture bay stands in for the plan's test bay: its cove is sand,
    its points rock, its tide ten metres at springs. The gale rises from an hour in to 36 knots two hours later
    and eases from the sixth hour; a gale over flat water does not make a sloop ride hard (her steady pull is
    about 5 kN), so the gale must have hours to raise its sea. The French chasse-marée starts 72 km off under
    double-reefed lugs (under full lugs the gale knocks her round and she lies stalled), runs 37 miles south and
    heaves to: she is sighted about five hours in, after the master's two offers. Making the demo found and
    mended: an anchor order dropped while the cables were being bent, the sternway report repeated at anchor,
    dragging told and untold every few minutes, riding hard said again the moment a second anchor was let go, a
    second slip offered for the anchor already slipping, and the wind said to "come aft" as she swung to it.
15. **The landing UAT's faults** (T89, 2026-12-17). (a) Aground with no stream anchor or kedge bent, the first
    lieutenant offers to bend the stream's cable first ("Shall I have its cable bent, to carry it out?"); once it is
    bent, the offer to carry it out follows as before. (b) The anchoring orders that take the ship in hand (come to,
    let go, weigh, slip, cut, carry out) answer whatever question stands, as a helm order does; bending, veering and
    heaving in do not. (c) Coming to an anchor: the bite needs the cable to bear a twentieth of the anchor's hold, so
    in a light air an anchor lies unbitten for as long as the air holds (53 minutes on rock in the landing). The
    master reports her brought up once the cable is veered and the anchor has not moved for five minutes
    (`BRING_UP_S`): she lies quiet to it, and says so if asked; its first bite later is not reported again. If it
    slides DRAG_TOLD after the veering, he says it is coming home. The period figures (research note, sections 1 and
    5): bending ten minutes, standing in at the master's pace, letting go and veering three or four; brought up
    within a quarter of an hour of the anchor going, in any weather the anchor holds in. (d) The master's anchoring
    reports give fathoms in words, as the other officers do.
16. **A lost anchor, judged as it goes** (A13, 2026-12-17). The judgement is made when the anchor is slipped
    (at the order), cut or parted, from what the game knows then, and kept on the anchor (`AnchorState.loss`,
    `src/orders/anchor-loss.ts`); recovering it drops the judgement, and the day's end writes the anchors still
    lost into the vessel's book (`bookAtClose`, read by the first command's record and letter). Necessity: an enemy
    in sight; force 8 or more (`GALE_FORCE`, by the mean wind); an anchor laid out, or she aground. Neglect: slipped
    or cut with none of those; parted when the master's last word on her riding (riding hard or driving) was not
    taken; parted on rock, where he warned at the letting go. Accident: parted in moderate weather, no advice
    refused, good ground. A lee shore is not judged apart: a gale is enough for necessity, and a lee shore in
    moderate weather is not the period's excuse for slipping. The judgement in port is the survey of Decided here
    18; the charge's cost and the Navy Board's letter are for the career frame to take up.

17. **The raid and anchorage UAT's faults** (T90, 2026-12-17; `test/anchoring/raid-uat.test.ts`). (a) An anchor
    ordered carried out with its hawser or cable not bent is bent first and carried out when bent
    (`bendAndLayOut`, `AnchorState.layAfter`), rather than refused. (b) An anchor laid out (`lead`) is reported as one
    to heave on (`laid` in the event's data): bitten, ready to heave; come home, it will not hold her. Its sliding while
    hove on is counted, so coming home is told. Hove taut with her aground and the capstan at a tenth of its rate for
    two minutes (`STAND_S`), the first lieutenant says once that she won't come, and the men hold the strain. (c) At
    anchor the status line's point of sail and the routine report say "at anchor". (d) The slip is offered only once
    an enemy is made out: known by name, or her colours read and not ours (`enemyInSight(..., { madeOut })`). Ruses
    under false colours therefore keep the first lieutenant quiet, as they would the deck. The anchorage's
    chasse-marée now heaves to about three quarters of a mile off, where her colours can be read. (e) No spring by
    boat, and no offer of one, from force 6 (the boats' `seaRisk`). (f) "Weigh anchor" with none named weighs every
    anchor she rides to, together, as `weighThen` does, and says a spring is cast off. (g) "What water have we?" at
    anchor gives at once the depth where she lies, to the quarter fathom, with the ground (T74 agreed the change in
    lead.ts). (h) The god view's fit looks three miles about her (`FIT_REACH`) and takes in her anchors.

18. **The survey in port** (A13b, 2026-12-17; the user's answer to the lost anchors, passed on by the coordinator:
    "charged if judged lost due to negligence, if that was the period custom", and the judge "would be aware of a
    captain's allies and enemies"). `survey(career, entry, yard)` (`src/exercise/anchor-survey.ts`) reads the
    circumstance judged at sea, which is the facts, and the yard's favour (`yardFavour`, T76: its own, less one for
    each enemy of his with friends there). Necessity passes. Neglect is charged, unless the favour is 2 or more
    (`NEGLECT_PASSED`). An accident is the borderline case and leans by interest: charged below 0, passed at 0 or
    above, on the captain's word as he vouches the boatswain's account. The survey reads the yard's favour only,
    not his standing or the admirals' regard: the accounts are passed at the yard. Left for the career work: the
    scene in port that tells it, what a charge costs him, and marking each entry surveyed.

19. **The anchorage's stranger** (T91 Q75, 2026-12-17; the UAT's fault 41, the recommended answer taken on the
    coordinator's word). The chasse-marée is a French coaster running for shelter from the gale, with a coded master
    (`src/orders/coaster.ts`, a commander of kind "coaster"). He stands in by a mark to windward of the cove's mouth,
    allowing for leeway, and runs down to a berth where she lies about three cables off the Pelican's bow as the demo
    brings her up, so the brig's broadside does not bear on her without a spring. What he does turns on what his
    people have read of the brig (his own book, `known.ts`):
    - **No colours, or French:** he takes her for French, as a master in home waters took a stranger until English
      colours went up (the merchant masters' research, SOURCED). He comes to an anchor at his berth (`comeTo`, as our
      master does), lets go his second bower if the first comes home, and rides out the gale. He weighs when the
      wind is down to force 5 and the sea to 2 m (`WEIGH_FORCE`, `WEIGH_SEA`), one anchor at a time with all hands,
      about 20:30 in this level, and stands out for the offing. The captain's choice is real: a spring and the guns
      once a boat can live (below force 6, from about 15:00), or slipping and going after her, or letting her go.
    - **English colours read:** he bears away for the offing before he is in the cove; at anchor, he slips his
      cables and runs. He makes sail for the wind as he goes.
    Two engine changes came with it. (a) Another vessel's anchor events are hers: `stepAnchors` tells our captain
    only of ours. (b) The wave drift on a hull shorter than 20 m on the waterline falls as the cube of her length
    over 20 m (`DRIFT_FULL_LWL`, `driftShare`; ESTIMATE): a body short against the seas rides them. Without it a
    coaster of 14 m dragged two bowers through the gale and could not weigh against the sea her five men hove on.
    The sloop and every larger class are unchanged.
    In a gale (force 7 and over) he comes to his anchor another way (T179, 2026-12-21): he bears away before the wind,
    lowers his fore and main lugs there, and rounds to under the mizzen. Hove to under all three lugs they flogged
    until one or both split, and with the fore lug gone she could not cast her head when he slipped. Our reading of
    good practice; no source was found for how a lugger came to an anchor in a gale.
    Since T181 her lugs are heavy canvas and hold either way at sixteen seeds of sixteen; he keeps to it as the seamanlike way.
    Fired on, taken, and the level's end: Decided here 20; the spring offered against her at anchor, 21.

20. **The stranger fired on and taken** (T91 Q75 step 2, 2026-12-17; the coordinator's defaults, to be put to the
    user). She is the convoy's one merchant (`world.convoy`, `Convoy.stranger`), so everything the first command's
    merchants do is hers: the merchant masters' character drawn by the seed, the alarm, running, striking by his dice
    when fired on (`strikeChance`), the first lieutenant offering the boat, and possession by boat with a prize
    master (`PrizeTaken`). While the coaster's master has her (state "sheltering", `coaster.ts`) the convoy reads
    what she makes of us from her own book's colours, and leaves her sailing to him; once she knows us, or has
    weighed, she is the convoy's, her offing standing for the first command's fog. As with those merchants, the
    first gun she hears tells her what we are: she cuts and runs unless already under our guns (two cables), and a
    shot falling about her may then make her strike. Struck at anchor she lies to it, the slip stopped and her sail
    taken in. The level ends, in its own words and with no first command's report, when she is taken, has got away
    to seaward, or at midnight (`ANCHORAGE_ENDS`). Firing on her under French colours or none is perfidy, as in the
    first command (`FiredUnderFalseColours`). The first command's convoy count, its remark that the convoy has not
    been seen and its fog are not said in the anchorage.

21. **A spring against an enemy at anchor** (T91 Q75 step 3, 2026-12-17; the coordinator's yes). At anchor, an enemy
    made out (T90), herself at anchor within `VESSEL_REACH` (1000 m, gun-shot for a sloop's guns; ESTIMATE), with no
    gun of ours bearing on her, the first lieutenant offers a spring as he does for a battery ("spring-offered",
    with `vessel` in its facts): "The chasse-marée lies at anchor within gun-shot, sir, and our broadside won't bear
    on her. Shall I put a spring on the cable?" Not in a sea a boat is at risk in, nor with a spring rigged already.
    The slip offer comes first when she is made out; the spring is asked once that is answered. A battery bearing
    is offered before a vessel. `enemiesInSight` (quarters.ts) gives the vessels `enemyInSight` counts.

22. **Sail or helm at anchor** (T93 item 4, 2026-12-17; the user's UAT: topsails set and a course steered with the
    anchor down, "to put some cable on the seafloor", and nobody said a word). An order that would have her sail or
    steer (any course, tack or wear, sail made other than bare poles, a chase, a station) while she rides to an
    anchor: the master asks first, "She's riding to her anchor, sir. Shall I weigh first? Or if it's more cable you
    want, I'll veer away and let her drop back." ("riding-sail", `questionAtAnchor` in officers.ts). Yes weighs every
    anchor down, the orders waiting on the last (`weighThen`, as "get her under way" does); any other answer gives
    the orders as ordered. Asked once for the anchors she lies to (`AnchorState.sailAsked`, cleared when one is let
    go). Not aground, nor of an anchor laid out to heave on, nor of one already weighing.

23. **The launch is a real boat everywhere** (A8b; the user's decision, 2026-12-17, by the coordinator's interview).
    Laying out an anchor, for kedging or for a spring, is the launch rowing it out as a boat on the water, drawn in
    the god view and the deck, and she can be seen, shot at or swamped. It applies in the first command and the
    raid too, not only the anchorage: the launch becomes a boat that can be hoisted out and sent like the cutters.
    Replaces Decided here 10's timed laying out once built.
24. **How the launch serves** (A8b, built 2026-12-17 overnight; taken here under the coordinator's overnight rule and
    sent to it as questions, the user may overrule each):
    - She is kept for the heavy work: the first lieutenant never chooses her for a prize or a landing
      (`BoatSpec.heavy`, `boatToSend`); she goes there only when named. So T62's offer to hail a struck vessel for
      her own boat, with every cutter away, stands as it was.
    - She carries every anchor laid out, the kedge too (A8a had the kedge in the cutter). A class with no launch
      that sails keeps A8a's timed laying out (Decided here 10).
    - Her pace laden is A8a's (0.6 m/s, a bower slung 0.35), held under the oars' own; her hoisting out from the
      booms is the boats' own (about eight minutes in a light breeze), not A8a's fifteen.
    - Swamped on the way, recalled, wrecked or lost, the anchor goes down where she is (or was last seen), its cable
      fast to the ship as laid; if she never got away with it (stove hoisting out, or sent on other work first), it is
      still aboard, and the first lieutenant says so.
    - A spring passed along a cable already down (A7) is not laying out an anchor: it stays timed work.
    All ESTIMATES.
25. **Found playing the anchorage from the captain's view** (2026-12-17 overnight, the coordinator's order; taken here
    under its overnight rule and sent to it as questions):
    - The first lieutenant does not offer to slip for an enemy while the mean wind is force 7 or more (28 kn): no
      seaman slips in a gale on a lee shore to go out to her, and the anchorage's orders forbid putting to sea while
      it blows. He offers once for each enemy (the finding's matter is the enemy, not the anchor that would be
      slipped, which changed when a second anchor was let go and he asked again).
    - Bringing her to an anchor ("anchor in nine fathoms", A5) is the master's work in the con (`ConWork`
      "anchoring"): he has the ship ("I have the ship now, sir") until she is brought up, and says what he means to
      do; before, the con gave the helm back as the order he had been working ended, while he went on sounding,
      heaving to and letting go.
26. **The order book in the anchorage** (2026-12-18, the coordinating session): the lone stranger (`Convoy.stranger`)
    has no "convoy" section ("Take the convoy's merchantmen", "Beat off her escorts"); the level's aims, from its
    written orders, speak of her.
27. **From J6's UAT of mission 2** (2026-12-18, passed on by the coordinating session; agreed with ce):
    - "Make for" a place in the level's written orders ends with the master saying she is there, with the lead's
      depth and the arming's ground, and heaving her to on it (`OrderCompleted` with `place`, world.ts; words in
      `orderDone`). Before, he handed back the helm and she stood on toward the shore in silence.
    - The anchorage's day closes when the gale has blown itself out: the mean wind reached force 7 and has stayed
      below force 6 half an hour since (`blownOver`, convoy.ts, `Convoy.blow`), once no stranger is left sheltering
      (her weighing in the evening and going ends the day as before). `ConvoyEnded` with how "blown-over"; the
      master's and the first lieutenant's words (`blownOverWords`) before the level-over line. ce's week reads
      `anchorageResult` at `ConvoyEnded` as before.
    - **Changed by T109** (the user's answer to J6's question 8, 2026-12-18): the gale's end no longer closes the
      day of itself. Once the mean wind has reached force 7, then stayed under force 5 (17 kn) an hour with her
      holding (no anchor down and dragging, not aground, not bilged), and no stranger is left sheltering, the
      first lieutenant offers to leave the rest of the day to the officers (`leaveTheDayOffered`, convoy.ts;
      finding `leave-the-day`, asked again each hour told no). Yes ends it at once (`leaveTheDay`, called from
      the session's answer): `ConvoyEnded` with how "blown-over", the same words. A wreck is never offered.
28. **Room to leeward, and "hove to" at anchor** (2026-12-18, the coordinating session; the rule agreed with ce):
    - Before heaving her to at a place in the written orders the master looks from it to leeward for `LEE_ROOM` (a
      hove-to drift of a knot for 40 minutes, three cables at least) by `shoalAhead` with `look.from`, along the lee
      and every 15 degrees out to four points either side (`LEE_FAN`: hove to she forereaches; in the anchorage's play
      at seed 3 she lay heading S by W and drifted SE onto the cove's head in sixteen minutes). If it is foul he stops
      short, at the nearest point with clear room, a cable at a time out to two miles, the bearings nearest to windward
      first (`leeRoomPoint`, pilotage.ts). A place the orders mark `anchor` (the anchorage) wants only ten minutes'
      drift, `LEE_ROOM_READY`: she is to let go there, and can the moment she sets toward danger. Played at seed 3 with
      the full room, she lay six cables out, took an hour and forty minutes to find nine fathoms, came onto the rock in
      the gale and bilged; with the shorter room she lies a cable or two short, brings up in nine fathoms in eleven
      minutes and rides it out. The words say "short" only when his route's end was moved (`Order.end`), not for the
      slack of coming up to the place: "I'll heave her to here, sir, three cables short of the anchorage: I'd not lie
      closer in this wind." The distance is from where his reckoning puts the place. ce adds his doubt's margin
      (`doubtMargin`, J7 4) to `LEE_ROOM`.
    - At anchor a heave-to left over from coming to is not said: the progress line, the status's "crew:" and the
      slate's "Doing" leave it out, and the con says "riding to her anchor" (the deck worker's play of the landing).
    - "Veer the small bower to sixty fathoms" and "give her more cable on the best bower" are read by the lexicon with
      the anchor named; the Jev verb and the model kind wait for the re-record (`rerecord-queue.md`).
    - The anchorage played from the career is the career's day, as T85 made the raid's: her name, the week's day for
      the date (`dayEpoch`), and the week's seed for the day (`careerDaySeed(c, "anchorage")`), from
      `anchorageOptionsFor` (ce's service.ts, agreed); kept in the command log's header as `anchorage` (`AnchorageDay`),
      so a replay is the same day. The blow is still the level's own height (GALE.kn); the morning's words against it
      are ce's (J6 item 20).
29. **The master chooses the berth by his chart, its swing clear** (2026-12-18, the coordinator, from the seed 3
    play: brought up in nine fathoms, at the long service in the gale her swing reached ground that dries on rock; she
    struck and bilged). For "anchor in N" he takes the nearest water of that depth (a fathom either way, by `chartSays`
    and the tide as it stands) whose swing is clear (`berthFor`, anchors.ts). The swing is the circle the cable he will
    veer sweeps, sized by the lead's depth at the scope he plans (`plannedScope`: the long service in a strong breeze,
    or when the orders look for a gale, `LevelOrders.galeLooked`, set in the anchorage). He weighs it against charted
    rocks, ground that dries and less water than she draws at low water (`swingFoul`, `swingRoom(..., "chart")`). If
    the nearest such water is foul, he takes clear water up to four fathoms deeper and says why (`BerthMoved`). He
    takes her there by the shoal router and rounds to. With nothing within five cables he stands on her heading, as
    before. Found on the way: hove to, as "make for" leaves her, standing on her heading she only drifted (an hour and
    a half at seed 3), and filling on her heading took her onto the western point; the berth by the chart mends both.
    Golden: the anchorage's demo now brings her up about a minute later.

    **"Make for the anchorage" does not give up an anchoring in hand** (2026-12-29; `src/orders/same-berth.ts`, `test/anchoring/make-for-same-berth.test.ts`). The two orders have one end (`orders-as-aims.md`). Coming to
    there, he says so and goes on: "That's where I'm bringing her to an anchor now, sir." Coming to short of it, or sent there to be anchored, he makes for it and keeps the depth and the anchor he was given. Riding
    there, he says that she is there, and does not ask whether to weigh. "There" is an anchorage of the written orders, with the berth within five cables of it, or the place the anchoring was ordered for. Another place or
    a course countermands it as before, and so does "make for the entry" in the pilot's channel, which means that she is to go in after all.

30. **A lee shore: the anchor let go in time** (T100, the user's decision of 2026-12-18; the research note, "Letting go
    in time"). A master's pilotage finding, `lee-shore` (`leeShore` in `src/orders/pilotage.ts`):
    - **Losing ground.** Every 30 s he notes her sea room: the nearest shoal water (less than she draws and a fathom)
      from dead to leeward to 60 degrees either side, within two miles. Where he judges her from follows what he can
      see (the coordinator, 2026-12-18: the officers act on what they would know). With the land in sight of the watch
      (`landInSight`), by the land: he sees her go by it, stream and all. Out of sight of it (night far off, thick
      weather), by his reckoning, which knows nothing of the stream that sets her in, as the lead's cast of the last
      minute corrects it (`leadPlace`: the point up or down the wind from his reckoning where the chart gives the lead's
      depth, within a fathom); and he allows half his doubt in the room he wants. With no lead going, out of sight of
      land, he cannot see her set in and says nothing: he may offer late, or not at all. A window judged partly by the
      land and partly by his reckoning is not judged. She is
      losing ground when, over the last ten minutes, she has been working to windward throughout (within 20 degrees of
      close-hauled, or tacking or wearing; not hove to, which is setting-down's), has gone to leeward over the ground,
      and her room has fallen by more than a tenth of a knot's worth. Ten minutes, not five: in the raid's golden play a
      wear from hove to filled five minutes and was taken for losing ground. He speaks once the ground is within an hour
      at that rate.
    - **The room an anchor wants** (`anchorRoom`): the cable at the scope he would veer for the wind (`plannedScope`,
      five or seven times the depth he believes she has), its reach along the ground, a cable (`BITE_ROOM`) for the
      anchor's drag before it bites, her drift while she is rounded to (`ROUND_TO_S`, two minutes) and while the cable
      is bent if it is not (`BEND_S`), and half his doubt of her place.
    - **With room** (level 0) he asks "Shall I bring her to an anchor while there's room?" (the deck's come-to, `what:
      "come-to"`, answered as the order on deck); the cables not bent, "Shall I have the cables bent, to let go while
      there's room?" (`bend`). **Without it**, or with more water than her cable will serve and no room (level 1, a
      remark, so said after a no), he says letting go won't hold her and clawing off is the only course. More water
      than her cable will serve and room yet: he says nothing until she is in less.
    - "What would you advise?" puts the too-close word first, then whatever he would have her do (more sail, as a rule).
    - He never lets go of his own accord.
    - **Measured** (`test/coast/lee-shore.test.ts`, a straight sandy shore, the sloop close-hauled with a stream setting
      her on): told yes at the last moment he would still offer, she brought up clear in five cases (streams of 0.8 to 1.5
      m/s, slopes of 1 in 60 to 1 in 15, 16 and 24 knots), 100 to 220 m short of the shoal water. All ESTIMATES.
    - In thick weather on the same shore: with the lead going, he offers at about the same moment as by day, and told yes
      she brings up clear; with none, he says nothing and she goes ashore.
    - Golden unchanged, the landing and the pickup by night among them: no scenario's play loses ground on a lee shore
      for ten minutes.

31. **Orders given at anchor, and laying her back** (T223, the user's UAT, 2026-12-25; replaces what T93 item 4 built, which asked
    once and then obeyed). An order that would sail her is explained and answered with the offer to weigh, every time. While
    the cable is slack the master will lay her back on it (`src/orders/lay-back.ts`). Shares and thresholds there are ESTIMATES.
    Decisions in `decisions.md`, measurements in `handoff.md`, both under T223.
32. **Weighing head to wind** (T254, the user's decision, 2026-12-28): the section below.

## Weighing head to wind (T254)

The user: "I'm ok with sweeps to turn her - that's something the master can notice and suggest when the captain calls to weigh anchor while headed
by the wind." In every level. The code is `src/orders/turn-first.ts`.

**What happens to her.** Weighed head to wind, no sail draws and she has no way on. As the cable shortens under about 2.4 times the depth the anchor
comes home, so she is already driving to leeward before it is off the bottom. Then her head falls off to one side, and she gathers way.

**When he asks.** Every one of these must be so:

1. She has sweeps, and they serve: a sea they can pull in, and no more than 21 knots of wind (ESTIMATE). The Albatross, the gun-brig and the lugger have them.
2. She lies so near the wind that no sail would draw, and is not being turned already.
3. There is no room. Round the place where he pencilled her anchor he takes the ground she would drive over: 180 metres to leeward and 12 more for each
   knot of wind, half as much to either side, all of it moved by the stream of five minutes. If his chart, with the tide, shows less there than her draught
   and a fathom, there is no room. (Where she lies in little more than that, it is her draught and half of what she has under her.) In the pilot's channel
   the sand is always near enough.
4. There is a course on which her sails would draw and she could stand on for two cables: the one ordered, if it is such, or the nearest to it.

**He does not ask** twice of one anchoring; nor of slipping or cutting, which are done in haste; nor in the pilot's pool once he has offered there to turn
her out (`turn-her-out`), or while the pilot warns that a boat is not back.

**Yes:** the sweeps are got out, the cable is hove in to three times the depth, at which the anchor holds and she turns easily, and when her head is within
three points of the course he weighs. If she is not round in ten minutes he heaves in all the same: the shorter the cable, the easier she turns.
Orders given meanwhile wait until she is free. **Any other answer** weighs her as ordered.

**The figures are ESTIMATES**, fitted to this engine and to no source. 360 weighings were measured, by the brig-sloop, the gun-brig and the lugger, 24 of each in each wind,
in one sandy berth, with the cable three and five times the depth. Three in four of them kept within this distance to leeward, for each class:

- 5 knots: 315, 965 and 126 metres. Either brig may drift a long way with no way on her, and his 240 metres holds only about half of theirs; it held all the lugger's. **In so light an air he is often silent when she would touch.**
- 8 knots: 226, 238 and 226. He allows 276.
- 12 knots: 316, 320 and 256. He allows 324.
- 16 knots: 371, 372 and 265. He allows 372.
- 20 knots: 328, 392 and 329. He allows 420.

From 8 knots none went farther to either side than he allows. As many as one in four of the brigs went farther to leeward, so in every wind he will sometimes say nothing and she will touch.

**What the offer is worth**, the brig-sloop, four games to each case, a bank 200 or 300 metres to leeward. With "get her under way", in 8 to 20 knots, no ship that was
turned first touched (25 games), and of the same 25 weighed as she lay, 23 did. With "weigh anchor, then steer north" the turn saved her in 8 and 12 knots and with the bank at
300 metres; with it at 200 she touched all the same in 7 games of 8 in 16 and 20 knots.

**Not done.** Vessels lying to leeward are not counted among the dangers. In more wind or sea than the sweeps serve in he says nothing at all, though the danger is
greater.

## Coming to by the helm (T273, 2026-12-28)

The user, coming into the pilot's pool: "I wanted to steer her into the wind with the way still on her, then go to bare poles, and use the sweeps to
rotate the ship while she drifted down and drop anchor pointed out, but I guess I should have dropped anchor first?" His answers: heave to with the ground close
ahead, "Obey, and warn once"; mooring with her head out, "Both". The practice is Dana's, "Coming to anchor" (`docs/references/anchors.md`): the topsails clewed up,
the helm put down, and the anchor let go when she has lost her headway.

- **Rounding her up** (`src/orders/round-up.ts`, order `round-up`; words `src/present/coming-to-words.ts`, read by `src/command/coming-to-words.ts`). The helm hard down and
  the sail clewed up. Before he puts it down he looks along her track (`trackRound`) for water, by what he knows: the pilot's soundings with the pilot aboard and in his
  channel, else the chart and the lead (`spare`). Without room he stands on up to four cables for it (`whereToTurn`); with none anywhere, he takes the best there is and says so.
- **How she comes up,** measured in open water for every class: the sloop under bare poles in ten knots of wind runs about 95 metres ahead whatever way she had, turning
  on a radius of 2.55 of her lengths. Under 0.9 of a knot she does not come all the way up, and the order is refused. In the pool she carries further than in the open, so
  the figures lean that way. They are right for the sloop and cautious for the larger classes.
- **Her way off** (under 0.3 m/s) he says so, and asks to let go if there is ground (`let-go-here`); if another officer's question is open he tells it instead. Left lying,
  he says once that she creeps ahead, falls off or gathers sternway, with the shoal water near (`FallingOff`). She may touch some ten minutes after the order if nothing is done.
- **One rule for both** (`comesUp` in `anchors.ts`): told to come to an anchor, he rounds her up himself with no square sail set to back, or where hove to she would
  carry on to shoal ground. Otherwise he heaves her to, as before. The pilot does not ask about anchoring short of the pool when she will come to rest in it.
- **Heave to:** with no square sail set the topsails must be set to be backed, which takes five minutes, and she runs on about 220 metres for each knot she has
  (`NOTHING_TO_BACK`). `heaveToWarning` says so once if shoal water lies within that.

### One order for all of it

"Moor her with her head out": `src/orders/moor.ts`, deck intent `anchor` with `what: "moor"` and `head`. It comes to as above; then an aim in hand (`kept.ts`, "moor") orders the
sweeps out as the helm goes down, so that they are manned as the anchor goes, and steers for the heading. Done with her head within three points for a minute; given up, and said,
when they have brought it no nearer in five minutes. Another course, the sweeps laid in or the anchor belayed ends it there.

**Measured** from the user's own moment (16:38, a knot and seven tenths, 210 metres short of the pool's middle and 34 west of the line, wind W by S nine knots, the fore topmast
staysail alone set). Rounded up: he stands on 120 yards, the helm goes down at a minute and a half, her way is off at five minutes, 160 metres on. Moored with her head out: anchor down at
five minutes, her head within three points of north by west at seven, on it at nine and a half. Neither touches, nor from 40 metres west of the line to 40 east.
Hove to: 330 metres, and on the bank at eight minutes. In twelve knots of wind the sweeps bring her head only some three points from the wind.

## The user's answers (2026-12-16)

The six questions went to the main session for the interview; the answers are kept under T75 in
`tickets.md`, and the six "Decided here" stand.

1. **Who brings her to an anchor?** The captain chooses the spot: "let go the anchor", "anchor here",
   "anchor in nine fathoms". The master does the work at that spot, and may advise on the ground and the
   depth, but no longer chooses a berth. There is no way yet to tell him "there": "come to an anchor
   there" waits for the chart below (`captains-chart.md` and `roadmap.md`).
2. **Real times**, with time compression to pass them.
3. **Seeded dice**, but effectively none on sand with a long scope (M4).
4. **A lost anchor** is charged only if lost by negligence, and only as the period judged it (the
   research note, section 3); whoever judges it knows the captain's friends and enemies, so the
   judgement reads the career's standing and people ashore (T73). The career notes the loss either way
   (M9, A13).
5. **The launch** may carry a bower, slung under her stern, in smooth water only.
6. **Cables bent at sea:** the player has them bent; the master asks when land is near.
