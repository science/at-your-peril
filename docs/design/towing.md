# Towing: ships towing ships, and the tow line parting

**Status:** the user's go-ahead in the evening run of 2026-12-10: "towing as a system, including
ships controlled with some sails (to keep them upright if not powered) and rudder control being
easier to tow than hulks/wrecks. And model tow lines parting as the consequence of high winds,
rough seas and towing a hulk vs calm seas, moderate wind, and a ship with rudder control and basic
sails for stability." Questions for the user: `docs/review/evening-questions.md`, "Towing".
**Built** 2026-12-11, steps 1 to 5; "As built" at the end says what differs from the plan.

The sketch this replaces (2026-12-08) recommended the boat first. The first-command session has
since built a boat in tow behind a prize, held at a point astern (`holdInTow` in
`src/orders/boat-officer.ts`). This plan is the other half: **ships towing ships**, with real
forces, which the user asked for now. The boat's tow is left as it is.

## The model

1. **The tow line is a spring with damping** between the tower's stern and the tow's bow: a
   hawser of 200 m (ESTIMATE, about 110 fathoms). It pulls only when stretched past its length.
   Its stiffness is its breaking strength over the stretch at which it breaks, a quarter of its
   length (ESTIMATE: the catenary's sag straightening and the hemp's own stretch together). Its
   damping is 0.4 of critical for the tow's mass. The pull is applied to both ships in the sailing
   step as an external force at those points (one of `ShipState.pulls`, anchoring.md M1), so the tow is dragged along, the
   tower is slowed and her stern is pulled toward the tow.
2. **Its strength** is the tower's hawser's: 300 kN (about 30 tons) for a frigate, 150 kN for a
   sloop or brig, 60 kN for anything smaller (ESTIMATES, from the old rule of thumb of the square
   of a hemp rope's girth in inches over four, in tons). Each rope is a little stronger or weaker
   than the rule, by a tenth either way, drawn when it is passed.
3. **The sea jerks it.** The waves surge the two ships against each other. The rope's stretch is
   given a swing at the sea's period whose speed is the waves' orbital speed (π·H/T for wave height
   H and period T) times how much the tow follows the sea: all of it for a hulk, 0.6 for a ship
   that steers, 0.4 for one that steers and carries a little sail to steady her (ESTIMATES). The
   damping turns that speed into snatches of tension; in a calm there are none.
4. **What the tow can do for herself,** by her state, decided from the ship:
   - **a hulk** (nobody aboard, or no rudder): her rudder swings free, wandering about ±12° over a
     minute and a half, so she sheers from side to side and jerks the rope;
   - **steering** (people aboard and a rudder): her helmsman steers for the tower's stern;
   - **steering and sailing** (sails she can set): she sets a small plan, close-reefed topsails or
     the nearest she has, as well, which steadies her and carries part of her own weight.
   "A ship with rudder control and basic sails is easier to tow" comes out of this, not a rule.
5. **It parts** when the tension passes the rope's strength: "The tow has parted, sir!" The tow is
   then on her own. High winds raise the sea and the tow's leeway, a hulk sheers and jerks: these
   are what part it, and the tests show both ends of the scale.
6. **Passing the tow** wants the two within a cable and a half and less than a knot and a half
   between them, and takes ten minutes (ESTIMATE: a line by boat or heaving line, then the hawser
   hauled across and made fast). "The tow is fast, sir: the brig is in tow."
7. **Casting off** is at once, from our end.
8. **The order** is one order on deck, `tow` (`DeckIntent`), with `what: "take" | "cast-off"` and
   the vessel: "take the brig in tow", "pass her a tow", "cast off the tow". Its Jev verb and model
   kind wait for the paid re-record. The first lieutenant answers.
9. **The god view** draws the tow line between the two, its colour by the tension's share of the
   rope's strength, with the tension in the label.

## Steps, test-first

1. The external pull in the sailing step (`test/sailing/pulled.test.ts`): a pull at the stern
   slows her and turns her stern toward it.
2. The rope (`test/orders/tow.test.ts`): no pull while slack; pull by the stretch; the tow dragged
   along within its length plus its stretch; the tower slowed.
3. The tow's state and her helm: a hulk's rudder wanders; a steering tow steers for the tower; a
   sailing tow sets a small plan.
4. The sea's jerk and parting: in a calm with moderate wind a frigate tows a ship with her helm and
   a little sail for half an hour and the rope holds, its peak far under its strength; in a gale and
   a high sea a hulk's rope parts; in the same weather between them, the hulk's peak tension is the
   highest, the steering ship's lower, the sailing ship's lowest.
5. Passing and casting off, the words, the god view, the help and the guide; the queue for the
   re-record.

## As built (2026-12-11)

- **Where it lives.** `src/orders/tow.ts`: `passTow`, `castOffTow`, `stepTows` (called in
  `stepWorld` before either ship is stepped, after `clearPulls` (`src/orders/pulls.ts`); it adds
  the pull of each fast rope to both ships' `ShipState.pulls`), `steerTow` (called just before a ship's crew is stepped, ours
  and the others'), `towState`, `hawserStrength`. `World.tows` holds the ropes; `Vessel.hulk`
  marks a ship with nobody aboard. The sailing step adds each of `ShipState.pulls` as a force at a body
  point (`src/sailing/step.ts`).
- **Groups of waves, not in the plan.** A steady swing at the sea's period did not part a hulk's
  rope in a gale: the peak stayed near four fifths of its strength. The sea comes in groups, so the
  swing now grows and dies away over eight waves, its highest 1.6 times the mean (ESTIMATE, from
  the usual ratio of the highest waves in half an hour to the significant height). With that, a
  hulk's rope parts in a gale and every other case measured holds.
- **What was measured,** a frigate towing a Thames-class frigate 230 m astern, with one seed:
  - force 4 (13 kn), sea 1 m, under topsails: the peak tension is 50 kN for a ship under sail,
    65 kN for one that only steers, 90 kN for a hulk, of a rope of about 296 kN. All hold.
  - force 6 (25 kn), sea 3 m, under reefed topsails: 162, 204 and 263 kN. All hold; the hulk is
    near the limit.
  - force 8 (38 kn), sea 6 m, under close-reefed topsails: 171 and 216 kN for the ship under
    sail and the steering ship; the hulk's rope parts after 22 minutes.
  The tests hold the first case under 30% of the rope's strength, the hulk parting in the third,
  and the order hulk, steering, sailing in the second.
- **The sailing tow is slow to make sail.** Her hands take over thirteen minutes to set three
  reefs in each topsail, the same work as in any ship. Until then she is steering only.
- **The order is a `DeckIntent`** (`tow`), answered by the first lieutenant in `cli/deck.ts`.
  Our own boats are refused ("recall her"): the boat's tow behind a prize is still the boat
  officer's, held at a point (`holdInTow`).
- **Not built (at first):** other ships towing by signal; a ship made a hulk by the game; the officers
  offering a tow; the master allowing for the tow. All but the second are built below.

## As built, the answers (2026-12-11, the convoy-orders worktree, the-convoy-orders.md step 13)

The user's answers to questions 2 to 7:
- **Q2, the parting line:** kept as built.
- **Q3, a hulk** (`towState(v, t)`): unmanned is a hulk. A manned ship is a hulk only with neither sail she
  can set nor a rudder (`rulings.wheel` with the relieving tackles not yet rigged). A prize with a prize
  crew is manned, even if `Vessel.hulk` is set.
- **Q4, the master allows for the tow.** Agreed with the first-command session, and built in tow.ts with
  nothing changed in `src/crew`:
  - `allowForTow`, before her crew step: with the tow fast and the sea at `TOW_SHORTEN_SEA` (2 m) or more,
    he shortens sail one step down her class's ladder, once for each tow (`Tow.shortened`). For our ship
    the master says "I've shortened sail for the tow, sir: <plan>." (event `TowSailShortened`).
  - `easeHelmForTow`, after her crew step and before she sails: `rudderCmd` is clamped to `TOW_HELM`
    (half) of the rudder's travel. The helmsman's own memory is left alone.
  - **Found:** the half helm eases the jerks a great deal. With a hulk under close-reefed topsails in
    force 8, the rope now holds in a 6 m sea (peak 279 kN of 296). It parts in 6.5 m after about 21
    minutes, and the parting test now uses that sea.
- **Q5, tow by signal.** A prize step `{ kind: "tow", vessel }` (`src/orders/prizes.ts`):
  - the prize master closes the vessel to a cable (keep-station "close"), lies to within `PASS_RANGE`,
    and passes the hawser (`passTow(world, o, v)`);
  - with the tow fast, he takes the next step signalled;
  - the flags are a private number, 121 (ESTIMATE), then the vessel's pendant or her quarter flag;
  - other ships' `TowFast` is said as "The Marie-Jeanne has the Deux Frères in tow, sir.";
  - read by the lexicon inside a signal ("signal ... to take the X in tow"), and queued for the
    re-record.
- **Found while building Q5: the hawser is veered to suit.** Two ships lying to drift apart while it is
  passed; in the test they were 277 m apart when it was made fast, and it parted at once. When made fast
  the rope's length is now at least the distance between the two ends, and its stiffness is reckoned
  from that length.
- **Q6, our boat in tow.** "Take the cutter in tow" veers our own boat astern on her painter
  (`veerAstern` in `src/orders/boat-officer.ts`). It is the same kinematic hold, `holdInTow`, as the first
  command's boat towed astern of a prize. She must lie alongside on her boat rope, or within hail with
  little way between and not sailing away. "Recall the cutter" (or "hoist in") hauls her up alongside
  as it does from a prize. Also mended:
  - the old refusal of our own boats in deck.ts never fired, because `isOurs` is true only of our ship;
  - a boat in tow no longer sets sail with the wind (`commandBoat`).
- **T36, the cutter towed astern and sent from tow (2026-12-13).** "Hoist out the cutter and tow her
  astern" (or "take the cutter in tow" of a boat stowed) hoists her out, lowered only with the way off,
  and veers her astern once rigged (`hoistOutToTow`, `BoatsState.towOut`). Sent from tow (possession,
  away, cast off) she is hauled up her lee side, manned and away in about 1½ minutes (`sendFromTow`,
  `haulUp`, `MAN_FROM_TOW` in boat-officer.ts); recalled, she is hauled up and lies there. With more than
  two knots on, the order waits for the way to come off (`BoatOfficer.send`), and the master offers to
  heave to. **A boat in tow astern:** a drag at our stern along the keel, `TOWED_DRAG` 0.06 m² for a
  25 ft boat by her length squared: about 0.3 percent of our speed at three knots in force 2. In force 5
  or more the boat's own dice are thrown each half hour at the hoisting's sea chance: swamped, she is
  cut adrift (`BoatSwamped`). Tests: `test/orders/sent-from-tow.test.ts`, `test/cli/sent-from-tow.test.ts`.
- **Q7, the first lieutenant offers a tow** (finding `tow-offered`, `towChecks` in lieutenant.ts). The
  vessel is a prize of ours not sent in, or a ship under our colours. She cannot make sail (every sail
  lost or split) and lies within `PASS_RANGE` with under `PASS_SPEED_KN` between us; we tow nothing and
  nothing presses us. He asks once for each vessel. Yes is the deck order "take her in tow". Tests in
  `test/orders/tow-offer.test.ts`, `prize-tow.test.ts`, `boat-tow.test.ts` and `tow.test.ts`.

