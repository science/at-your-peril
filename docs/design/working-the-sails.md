# Working the Sails: Spill, Clew Up, Furl, and Canvas That Splits

Status: **approved** (2026-12-05), with the user's answers to its decisions below. **Built: R1 to R7** (2026-12-05). Research: `docs/references/sail-handling.md`, with
the period texts kept in `docs/references/sources/`. Steps are numbered R1 to R7. The hoy
(`the-hoy.md`, being built) adds "shiver" and "fill"; this plan builds on those orders and
does not change them.

## Why: what UAT found

The user was close-hauled in force 4 under all plain sail. They ordered "topsails", then
"double-reefed topsails", then "storm staysails", over 150 seconds, and the speed barely moved.
A replay of the parse journal showed why:

- **Only the light sails had come in.** Both courses and all three topsails were still drawing
  when the user ordered "heave to" 150 s after the first order.
- **Each new sail order threw away the work in progress.** `orderSailPlan` clears every mast's
  queue of jobs and plans again from the sails as they stand. The job a mast was partway through
  starts again from nothing.
- **A sail stops drawing only when its own furling job reaches it.** Each mast works one queue,
  top down: royal, topgallant, topsail, course. Measured from all plain sail, steady, a single
  "storm staysails" order: the topsails stop drawing at +360 s, the courses at +600 s and +660 s,
  and she slows to 2.1 knots only about 18 minutes after the order.
- **The game already knew better in one place.** Heaving to hauls up the courses in 45 s of deck
  work (`CLEW_UP_COURSES` in `src/crew/manoeuvres.ts`). A sail order takes the same courses
  six to ten minutes.
- **"Double-reefed topsails" set the courses again.** That is correct: the plans follow
  Beaufort's 1806 scale, where that plan carries the courses. The reply said "All hands to make
  sail", which is the only sign. It is noted here as a trap, not changed.

The steady speeds under each plan are right: 5.2 to 6.0 knots full and by under all plain sail
in force 4 is Beaufort's own definition of force 4 ("would go in smooth water from 5 to 6
knots"). What is wrong is how sail is taken in and set.

## What the period did (summary of the research)

Taking a sail in was two jobs, done by different men.

1. **Spilling it, from the deck.** Hands on deck let go the halyards so the yard comes down
   ("clew down"), haul the clewlines and buntlines so the sail is gathered up under its yard
   ("clew up"), and brace the yard so the wind spills out of it. A course is "hauled up" by its
   clew garnets and buntlines. A staysail or jib is hauled down by its downhaul, a spanker
   brailed in. The sail stops drawing as soon as this is done. Lever (1808): "In reefing a
   Topsail, the Halliards are let fly, the Clew-lines hauled on, and the Weather Brace rounded
   in, to spill the Sail." Lever's glossary: "To spill: To take the Wind out of the Sails by the
   Braces, &c. in order to reef or hand them."
2. **Furling it, aloft.** Then "the Men go on the Yard to furl the Sail" (Lever). This is the
   slow part, done mast by mast by the topmen.

In an emergency all of the first job happens at once. Dana's squall drill (1841): "put the helm
hard up, let go the spanker sheet and outhaul, and the main sheet. Clew up royals and topgallant
sails, haul down flying-jib, haul up the mainsail, and clew down the mizzen topsail." Falconer
(1780) gives "to let fly a sheet, as in a squall of wind which endangers the ship."

The danger in a sail that is spilled but not stowed is the canvas itself. A sail shaking hard in
a strong wind splits. Lever explains why the weather clew is clewed up first: "for if the lee
Sheet were eased off first, the Sail might shake so violently as to split." Steel (1794) clews
up topsails at the mastheads before anchoring because "you run less danger of splitting and
tearing the sails than by any other method." Spilling lines were rove in bad weather to hold a
course or topsail tight to its yard while it was reefed or furled (Falconer).

Canvas that is set and drawing splits too. The ships' logs show it happening more often than
spars carrying away. *Neptune* after Trafalgar: "Set main staysail, which immediately blew to
pieces … ¼ past 2, it blew to pieces" (the main course). *Culloden* in 1794, keeping station in
the line: "Split the main topsail. Unbent do. and bent a new one." A split sail could save its
mast (Melville: the rent main topsail "saved the main-mast"). And flogging canvas strains the
spars: Boyd has a flogging royal shake "the top-gallant mast like a whip stick."

Keeping sail shivering, aback or in its gear on purpose, instead of furling it, was ordinary
practice. Luce (1868) on fast ships in squadron: backing the mizzen topsail "is frequently done
in preference to furling royals and top-gallant sails. A fast-sailing vessel will sometimes keep
her station for hours, with her mizzen topsail aback." The logs of 1794 have ships "backed and
filled occasionally to keep our station in the line." Lever has topsails "kept shaking by the
Weather Brace" while they are hoisted. Clewed-up sails let a captain "set the sails at very
short notice" in action (Willis, 2004, citing the Barrington Papers).

How long it took: Crawford, off Toulon about 1804, could "reduce the canvass in ten minutes from
royals to storm staysails, with top-gallant masts on deck." Byng's lieutenant in 1756 allowed
five minutes to strike and stow the topgallants and staysails. Hall contrasts reefing topsails
"in a few minutes" by day with labouring "for an hour at night".

## The idea (the user's direction)

"This is where a tricky master and captain can do better than the regulations." The captain
gets a real choice between two ways of reducing sail:

- **Spill the sail and keep it out:** shiver it, or clew it up and leave it hanging in its gear.
  Drive comes off in a minute or less, and comes back as fast: fill it, or sheet it home and
  hoist it. But canvas that is out and not drawing flogs, and in a strong wind it may split,
  just as a spar loaded past its rating may carry away.
- **Take the sail in or make it, properly:** clew up and furl, or loose and set. This is safe
  but slow, measured in minutes aloft.

The regulation answer, which the master gives by default, is to furl what is not wanted. A
captain who knows his ship can keep canvas ready in its gear through a squall and have it
drawing again the moment the squall passes. If he leaves it there when the wind rises, he loses
a sail.

## Target

1. A sail being taken in loses its drive within about 15 s of the order (the spill) and is
   clewed up within about a minute, for all the sails at once. Stowing them follows over the next ten minutes or so for an average crew
   (half that for a crack crew), and changes nothing in the ship's speed.
2. A new sail order keeps the work already done.
3. A sail can be left in its gear, clewed up and not furled, and set again in about a minute.
4. A sail that is shivering, let fly, or hanging in its gear can split in a strong enough wind,
   with risk rising steeply with the wind. Set canvas pressed too hard can split as well, a
   little before its spar would carry away. Flogging canvas strains its mast. A split sail
   draws no more and is lost for the day.
5. Reefing takes the reefed sail's drive for as long as the reef takes, as Lever describes.
6. The master warns when canvas is flogging in a wind that will split it, and proposes filling
   or furling it.
7. Everything already built still works: the milestone 1 demo, the sea trials, working up, the
   bring-to station and its master, the officers, and the hoy.

## Demo script (the acceptance test, `test/cli/sail-drill.test.ts`)

A new scenario, `sail-drill`, gives a steady force 4 rising to force 7 over an hour, so the
whole range can be shown in one game. (A fixed-wind world for the tests; the scenario is for
UAT.)

1. `npm start sail-drill`. Under all plain sail, full and by, about 5.5 knots.
2. "Spill the sails." Within about 15 s every sail lifts, its yards braced to the wind and its
   sheets eased; nothing is taken in. She loses way steadily. "Fill the sails": drawing again
   within the same time, and she gathers way.
3. "Clew up the courses." The courses are hauled up within about a minute: "Courses hauled up,
   sir." She slows by about a knot over the next few minutes.
4. "Set the courses." They are sheeted home within a minute, from their gear, without anyone
   going aloft. Speed comes back.
5. "Storm staysails." Every sail but the three staysails is spilled within about 15 s and
   clewed up within a minute: "All hands to shorten sail." The topmen then furl, mast by mast,
   for about ten minutes. Halfway through, "plain sail": the sails not yet furled are sheeted home from their
   gear within a minute, and the topmen loose the ones already furled before they can be set.
   The work already done is kept, never started over.
6. The wind rises to force 6. "Clew up the topgallants," with no order to furl them. Hanging in
   their gear they are safe in this wind, and the master says nothing. "Set the topgallants":
   they draw again within a minute.
7. Force 7. "Shiver the main topsail," to hold her back. The topsail shakes in a wind above its
   limit. A minute later the master: "The main topsail is shaking itself to pieces, sir. Shall
   I fill it?" The captain says no. Within a few minutes: "The main topsail has split, sir!" It
   draws no more, and the god view marks it torn.
8. "Let fly the topgallant sheets!" The topgallants stop drawing within seconds, and the crew
   clews them up at once, as they would. In force 7 they may or may not survive the half
   minute of flogging, with a fixed seed in the test.

## The model

### 1. The states of a sail

Today a sail is set or not set, with a reef count. It becomes one of these:

- **Furled:** stowed on its yard, or hauled down and stowed for a staysail or jib. No force, no
  risk.
- **In its gear:** clewed up, hauled up, brailed in or hauled down, but not stowed. It hangs
  in folds under its yard. It gives no drive, a little windage, and some risk in strong wind.
- **Set,** in one of the trims that exist today: **drawing** (`auto`), **aback**, or
  **shivering** (`luff`, the hoy's "shiver"). Shivering is per mast, as the hoy built it.
- **Let fly:** its sheets let go, flogging. No drive, the most flogging drag, the highest risk.
  This is a passing state: the crew clews up a sail they have let fly as soon as they can.
- **Split:** torn. No drive, a little drag from the remains until it is furled (cut away and
  stowed). Lost for the rest of the day.

The reef count stays as it is. A sail being reefed is spilled for the length of the reef: it
counts as in its gear while the topmen are on the yard.

`SailState` gains a `stage` (furled, gear, set, flying) and a `split` flag. `set` stays
as a derived accessor so the existing callers keep working, and is removed step by step where
the stage is clearer.

### 2. The work: deck and aloft

The crew's work becomes two kinds of job, done by different men at the same time:

- **Deck jobs:** letting go halyards and sheets, hauling clewlines, buntlines, clew garnets,
  downhauls and brails, sheeting home and hoisting. Quick. Each sail's gear is manned by its
  own hands, so all of a plan's deck jobs go on at once, as in Dana's squall drill and Lever's
  "the Clew-lines, Down-haul Tackle and Weather Brace are well manned". "All hands to shorten
  sail" is the period call. (A watch on its own, with the other watch below, is for later.)
- **Aloft jobs:** loosing a furled sail before it can be set, furling a sail that is in its
  gear, and tying in or shaking out reefs. Slow. One aloft lane per mast, the topmen, as today.

Taking a sail in is a deck job (spill and clew up), then an aloft job (furl), which can start
only after the clew-up.

**Every taking-in begins with a spill** (the user's idea, decision 3). The first things done on
deck are to let go the halyards, start the sheets and round in the weather brace (Lever's order,
`sail-handling.md` section 1). So a sail being taken in loses its drive in the first 15 s of its
clew-up job, the spill. It then flogs, at the risk of a shivering sail, until it is clewed up,
and hangs in its gear after that. Because all of a plan's deck jobs start together, "topsails"
from all plain sail takes the drive out of every other sail within about 15 s, and they are
clewed up within a minute and furled over the next ten. Setting a furled sail is an aloft job (loose), then a deck job (sheet home and
hoist). Setting a sail from its gear is the deck job alone. Reefing is a deck job (clew down and
spill), an aloft job (tie in the reef), and a deck job (hoist and sheet home again).

Order of work, from Lever and Dana: when shortening sail, all the clewing up starts at once
("Before the Topsails are reefed, the Top Gallant Sails are lowered and clewed up"), and the
topmen then furl from the top down. When making sail, the topmen loose, then the deck sheets
home and hoists from the deck up.

Working figures for an average crew in moderate weather. They are estimates set from the
research (`sail-handling.md`, sections 2 and 3), which gives the order of the work and a few
whole-evolution times but no time for each rope. The crew's training and the wind scale them,
as they scale today's figures:

- Spill: 15 s for any sail, the start of its clew-up. Let fly: 5 s.
- Clew up or haul down, spill included: royal or topgallant 30 s, topsail 60 s (halyards let
  go, clew down to the cap, clew up), course 45 s (the figure heaving to already uses),
  staysail or jib 20 s, spanker 30 s.
- Sheet home and hoist from its gear: royal or topgallant 30 s, topsail 60 s, course 45 s,
  staysail or jib 20 s, spanker 30 s.
- Aloft: today's `BASE` figures less the deck part. Furl a course 180 s, a topsail 180 s, a
  topgallant 120 s, a royal 90 s, a staysail 40 s; loose a sail before setting it 60 to 90 s; a
  reef band 240 s for a topsail, as now.

With these, a single "storm staysails" from all plain sail takes the drive out of every sail
within about 15 s and clews them all up within about 60 s, for an average crew in force 4. It
stows them all in about ten minutes: Crawford's "ten
minutes from royals to storm staysails". A crack crew halves both. Today it takes ten minutes to
stop the courses, and thirteen to stow.

**The wind and the ship's heel slow the deck work.** Melville saw a topsail yard that would not
come down with its halyards let go, because the full sail held it up. Clewing up in a strong
wind, close-hauled, takes longer, by the same weather factor the aloft work uses today.

**Keeping the work done (R1).** When a new order is given, a job already under way is kept with
its time if the new plan still needs it (the same sail, the same operation). A sail half furled
stays half furled. Jobs the new plan does not need are dropped, and the sail is left where it
is: a sail clewed up for a furl that is no longer wanted stays in its gear, and is set again
from there, quickly.

**Heaving to** uses the same deck job to haul up the courses, so the 45 s lives in one place.
The courses are left in their gear while she lies to, which is what the master does today
(`leaveSails` keeps them hauled up).

### 3. Forces

- **In its gear:** no drive. Windage at a drag coefficient of 0.05 on a quarter of the sail's
  area (estimate: the sail is gathered close under its yard). Small next to the hull and spars.
- **Let fly:** flogging drag as for a shivering sail today (`FLOGGING_CD`, 0.15 on the whole
  area), but no lift.
- **Split:** drag at 0.05 on half the area until it is furled.
- **Shivering:** unchanged from the hoy.

### 4. Canvas that splits

Each sail gets a hazard rate, as each spar section has today (`carryAwayRate` in
`src/sailing/rig-loads.ts`): zero up to a limit, then rising steeply. The rate depends on the
apparent wind at the sail's height and the sail's stage:

- **Let fly:** the sail flogs freely. Light canvas (royals, topgallants, staysails, the jib)
  can flog without harm up to about 22 knots of apparent wind, the top of force 5. Topsails and
  courses, of heavier canvas, can flog up to about 28 knots, the top of force 6. Above the
  limit the rate rises as for spars: about ten minutes of grace at 10 % over, a minute at 30 %
  over. So a topgallant let fly in force 7 lasts about a minute, and a topsail let fly in force
  8 a minute or two. That agrees with Hall's frigate, which saved her topsails in a squall and
  lost her topgallants.
  (T181, 2026-12-21: a lugger's fore, main and mizzen lugs are heavy canvas, a boat's lugs light.)
- **Shivering,** with the sheets home and the wind on the sail's edge: it shakes less than a
  sail let fly. Its limit is 5 knots higher.
- **In its gear:** the clewlines and buntlines hold the folds, so the risk is much less. Its
  limit is 15 knots above the let-fly limit: about 37 knots for light canvas and 43 for heavy.
  So canvas clewed up in a squall at force 5 or 6 is safe for as long as the captain likes.
  Canvas left hanging into a gale lasts tens of minutes, as Dana's topgallants did, and then
  blows loose.
- **Drawing:** canvas splits from the pressure of the wind as well. The logs show it going more
  often than spars. Each sail is rated at its spar section's rating, with a hazard that rises a
  little sooner, so overpressing usually splits a sail before the spar carries away. A split
  sail stops loading the spar, so it often saves it, as Melville saw. The master's judgement
  keeps every spar within its rating at the top of the force, so it keeps the canvas within its
  rating too, and his sail table is unchanged.
- **Flogging strains the mast.** A sail flogging above its limit adds a jerking load to its spar
  section's stress (estimate: a third of the force it would draw full). In a gale, a flogging
  topgallant may take the topgallant mast with it, as Boyd and Dana warn.

These limits are estimates set from the research (`sail-handling.md`, section 4), and are tuned
in R4.
- **Aback:** no extra risk to the canvas. The danger of being taken aback is to the spars, and
  that is already in the spar stress.
- **Clewing up well:** a well-trained crew clews up the weather clew first, as Lever teaches,
  and adds no risk. A poor crew adds risk during the clew-up in strong wind (the crew's
  training scales the limit, as it scales handling today).

All rolls go through the world's `Rng` with their own labels (`sail.split.<id>`), as spar rolls
do, so replays reproduce them exactly. A split is an event of significance 3, like a spar
carried away: it pauses the game and appears in the Port Admiral's letter ("I note with concern
the main topgallant sail split").

### 5. Orders

New orders, with their period words:

- **"Clew up the topgallants"** (also "haul up the courses", "haul up the mainsail", "brail
  up the spanker", "haul down the jib", "clew up the fore topsail", "clew up everything"):
  to its gear, not furled.
- **"Furl the topgallants"** (also "hand"): clew up if needed, then stow.
- **"Set the courses"** (also "sheet home the topsails"): from its gear in a minute, or from
  furled with loosing first.
- **"Spill the sails"** (also "spill everything", "shiver everything"): the stop-her-now
  order, with nothing taken in. Every set sail is spilled within about 15 s and kept set:
  square yards braced to the wind, as the hoy's "shiver" does, and the sheets of the
  headsails, staysails and spanker eased until they lift. "Fill the sails" (the hoy's order)
  makes them draw again within the same time. Running before the wind, a square sail cannot be
  spilled by its braces alone (the yards reach their stops with the sail still full), so on a
  run the square sails are clewed up into their gear instead, ready to set again in a minute.
- **"Spill the sails and set topsails"** (or "spill everything but the topsails"): the
  compound reads as the plan alone, "topsails", because every taking-in already begins with a
  spill. The parser accepts it so the captain can say what he means.
- **"Let fly the topgallant sheets"** (also "let fly everything", "let go the topsail
  halyards"): faster than a spill, 5 s, at the highest risk to the canvas. The crew clews up
  next on its own.
- **"Reef the fore topsail"** (also "take a reef in the main topsail"): one sail at a time, so
  the others keep drawing while it is reefed. Today's "take another reef" reefs all three
  topsails at once, and still does.
- **Presets** ("topsails", "storm staysails") keep their meaning: set exactly that plan, and
  furl the rest. That is the regulation behaviour and the master's default.

Sails are named singly ("the fore topgallant") or in groups (royals, topgallants, topsails,
courses, headsails, staysails, spanker, and "everything"). Named groups join the lexicon offline;
Jev and the model learn the new verbs in R5, which needs one paid re-recording (approved as part
of the live suite).

### 6. The master and the officers

- **Flogging canvas (new finding, the master, nature: harm).** Canvas shivering, let fly or in
  its gear whose split hazard is above zero, or will be at the top of the present force. The
  grace period is short, because the danger is quick. What he proposes depends on how the
  canvas stands:
  - Shivering: "The main topsail is shaking itself to pieces, sir. Shall I fill it?" Yes fills
    it.
  - In its gear: "The topgallant sails are flogging in their gear, sir. They'll split if
    they're not handed. Shall I furl them?" Yes furls them.

  The re-raise rule (`REASK`) governs asking again. Canvas let fly is clewed up by the crew
  without asking.
- **The officer of the watch** reports a split sail as he reports a spar carried away.
- **The master's own handling** (bring-to, the hoy, "make all sail she can carry") uses the
  new jobs. His sail table (`src/trials/sail-table.ts`) measures steady speeds and spar
  stress, which do not change. Canvas ratings are derived from the spar ratings, not stored in
  the class, so the table's fingerprint is unchanged too.

### 7. Presentation

- **The captain's view:** `sails` lists each sail by stage ("fore topgallant: clewed up,
  hanging in its gear"; "main topgallant: split"). Reports say "Courses hauled up, sir" when a
  clew-up is done, and "Topgallants furled, sir" when the stowing is.
- **The god view:** the sails layer colours each sail by stage (drawing, shivering, let fly, in
  its gear, furled, split). The work panel shows the deck jobs in hand and each mast's aloft lane. A canvas
  meter beside the spar stress shows each sail's split hazard.
- **Help and the player guide:** the sails topic and `docs/player/sails.md` explain the two
  ways of reducing sail and the risk. `commands.md` is regenerated.

## Work breakdown (test-first, in order)

Each step follows the red/green cycle and ends with a green `./scripts/test.sh` and a push, with
its god-view layer, help topic, player-guide page and the test counts where it touches them.
R1 can be built while the hoy is still in progress; R2 onward should wait until the hoy is
pushed, because both change `world.ts`, the god view and the sail orders.

1. **R1, keep the work done.**
   - Tests: a re-issued plan keeps a job's elapsed time when the new plan needs the same job; a
     job the new plan does not need is dropped and leaves the sail where it is; the UAT
     sequence (topsails, then double-reefed topsails, then storm staysails, 18 s and 50 s apart)
     loses no work on a mast whose job carries over. Every existing test stays green.
2. **R2, the stages of a sail.**
   - Tests: furled, in its gear, set, let fly and split give the forces above; `set` as derived
     from the stage agrees with every existing caller; heaving to leaves the courses in their
     gear; a replay reproduces every frame hash.
   - The god view colours sails by stage; `sails` names each stage.
3. **R3, deck and aloft.**
   - Tests: from all plain sail, "storm staysails" spills every sail within 20 s and clews
     them all up within 90 s for an average crew in force 4 and stows them in 8 to 12 minutes, and a crack crew takes about
     half; a sail set from its gear draws within 60 s, one set from furled not before 2
     minutes; reefing spills the sail for the reef; shortening clews up every sail at once and
     furls from the top down; making sail looses aloft then hoists from the deck up; heaving to hauls up the courses in the same 45 s as now.
     The bring-to demo, the sea trials and working up stay green; their par times are
     re-measured and the decision log records any change.
   - The work panel shows the deck jobs and the aloft lanes.
   - As built: a job is a list of steps (`clew`, `hoist` on deck; `loose`, `furl`, `reef`,
     `shake` aloft) in `src/crew/sail-handling.ts`. Aloft figures: furl a course or topsail
     180 s, a topgallant or royal 110 s (royals share the topgallant section, so one figure),
     a staysail 40 s, the spanker 60 s; loose a course 90 s, a topsail 70 s, a topgallant 60 s,
     a staysail 25 s, the spanker 30 s. A reef or shake-out on a sail not set is done while it is
     loosed. A spilled sail is `flying` until it is clewed up. `heaveToCarry` is unchanged: par
     moved by at most 18 s in any trial (bring-to +2 s).
4. **R4, canvas that splits.**
   - Tests: no split in force 4 in any stage; a topgallant let fly in force 7 splits within
     about a minute with a fixed seed, a shivering one later, and one in its gear much later
     still; drawing canvas never splits below its rating, and overpressed canvas usually
     splits before its spar carries away; a split sail stops loading its spar; flogging canvas
     above its limit adds to its spar's stress; rolls use their own labels and replay exactly; a split pauses the game, is reported, and appears in the
     letter.
   - The god view's canvas meter.
   - As built (`src/sailing/canvas.ts`, decision log 2026-12-05): flogging limits against the
     apparent wind at the sail's height; drawing canvas rolls on its section's stress at three
     times the spar's hazard; flogging load ramps in over 20 % above the limit; the `letFly`
     flag marks a sail let fly by order; the god view's Canvas panel lists each sail's ratio.
5. **R5, the orders.**
   - Tests: each new order in the lexicon with fixture groups; groups and single sails resolve;
     "spill the sails" spills every set sail within 20 s and keeps it set, close-hauled and
     on a run (where the square sails go into their gear); "fill the sails" restores drive;
     "spill the sails and set topsails" compiles to the topsails plan; "let fly" acts within
     5 s and the crew clews up next; presets still furl what they drop;
     refusals ("the fore topgallant is split, sir"). Jev and the model re-recorded for the new
     verbs (`./scripts/test.sh live`).
   - Help topic, player guide, `commands.md` regenerated.
   - As built (decision log 2026-12-05): `src/ship/groups.ts` names the sails; the order
     `handle-sail` builds a sail target from the plan in hand; "spill" and "fill the sails" are
     deck orders (`src/orders/deck.ts`); Jev's `handle_sail` verb, with the words deciding
     between a plan and named sails.
6. **R6, the master warns of flogging canvas.**
   - Tests: the finding fires after its grace period when a sail's hazard is above zero, or
     will be at the top of the force; yes furls; no silences by the re-raise rule; it does not
     fire for canvas drawing normally.
   - As built (decision log 2026-12-05): two finding kinds, `shaking-canvas` and
     `flogging-in-gear` (`canvasChecks` in `src/orders/officers.ts`), a minute's grace, and a new
     order `fill` for the yes; the god view's officers panel shows them with their clocks.
7. **R7, the drill scenario, the demo and the record.**
   - The `sail-drill` scenario; `test/cli/sail-drill.test.ts` plays the demo script above;
     the sail table checked current (`test/trials/sail-table.test.ts`); the decision log,
     `CLAUDE.md` (handoff and test counts) and the references index brought up to date.
   - As built (decision log 2026-12-05): the demo script plays with the squall (step 8) before
     the shivered topsail (step 7), under close-reefed topsails, because the main topgallant
     shivers with its topsail and would split first; force 6 at 23 knots, the shiver at 30.
     Playing it fixed a false "taken aback", raised the in-gear limit by 2 knots, and let the
     master warn of flogging canvas while the hands are at other work.

## Decisions (the user, 2026-12-05)

1. **Set canvas splits before its spar, usually.** "Typically a canvas will split before a spar
   lets go." Each sail is rated at its spar section's rating, with a hazard that rises a little
   sooner. The spar calibration against Beaufort's scale and the master's sail table stand,
   because they keep every spar within its rating at the top of the force.
2. **Replacing a split sail is postponed,** and added to the roadmap (`roadmap.md`, "Sails and
   canvas"). A split sail is lost for the day and noted in the letter, as a spar is. When it
   comes, it needs the period's rules for bending a new sail at sea. The user suggests running
   before the wind, near the wind's speed, so the new sail goes up in the least apparent wind.
3. **Presets furl what they drop,** the regulation behaviour. The user added the big idea of
   the new system: **"spill the sails"**, which takes most of the drive out at once, followed
   by a sail order that takes effect over the following minutes. "Spill the sails and set
   topsails only" spills everything but the topsails at once (not let fly), and then takes them
   in. Refined in planning, with the user's invitation to push back:
   - **Every taking-in begins with a spill,** so the compound needs no separate step. A preset
     order spills each sail it drops in its first 15 s, then clews it up and furls it. "Spill
     the sails and set topsails" reads as "topsails", and the parser accepts the longer form.
   - **"Spill the sails" on its own spills every set sail and keeps it set,** to be filled
     again in the same time. It is the order for "stop her now, decide later".
   - **"At once" means about 15 s,** the time to let go halyards, start sheets and round in the
     braces. Only letting fly is faster, 5 s, and it is the riskiest for the canvas.
   - **On a run, square sails cannot be spilled by bracing,** because the yards reach their
     stops with the sail still full. There "spill the sails" clews them up into their gear.
   - **The risk is real but short.** A spilled sail flogs at a shivering sail's risk until it
     is clewed up, about half a minute. That matters only in strong wind, which is the period's
     reason for clewing up the weather clew first.
   - **The bring-to master is affected.** He counts on her carrying her way while the courses
     are hauled up (`heaveToCarry`, 45 s). With the spill, the courses' drive comes off in the
     first 15 s. R3 re-measures his station-keeping and the decision log records the change.
4. **Reefing takes the sail's drive while it is reefed.** Agreed. "Reef the fore topsail"
   reefs one mast at a time to keep way on.

## Out of scope

Moved to the roadmap (`roadmap.md`, "Sails and canvas"), at the user's direction: replacing
split sails, the sail's condition (old canvas splits sooner), sails damaged by shot, a watch
working sail on its own with the other watch below (all hands are assumed here), the topsail
yard lowered on the cap as its own state (here it is part of clewing down), setting and taking
in studding sails by stages (they keep today's single job), and squalls as a weather event
(the gusts already in the weather are used).
