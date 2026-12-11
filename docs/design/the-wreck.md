# The wreck of a fallen mast, and emergency stays

**Status:** the user's go-ahead in the evening run of 2026-12-10, from milestone 2's damage step
(`roadmap.md`, step 7: "emergency stays" and "the wreck of a fallen mast"). Questions for the user:
`docs/review/evening-questions.md`, "The wreck".

## What the game does now

- A spar carried away by the wind (`rigCheck`, `src/sailing/rig-loads.ts`) or shot away
  (`woundSection`, `src/orders/rulings.ts`) is gone at once: its section and every one above it are
  marked lost, and their sails are lost. Nothing of it stays with the ship. The balance session's
  rule (`src/crew/balance.ts`) then rebalances her by the helm she carries.
- A stay shot away halves the mast's strength (`UNSTAYED`) until the boatswain's mates have knotted
  it, 300 s later (`STAY_S`); nothing else happens, and no officer speaks of it.

## What the period did

A mast that went by the board fell over the side, usually to leeward, still held to the ship by its
shrouds, stays and running rigging. With its yards and wet canvas in the water it acted as a drag,
like a sea anchor on one side: she slowed, her head was pulled toward it, the guns on that side were
masked by spars and canvas lying across the ports, and in a seaway the butt of the spar could pound
a hole in her side. The boatswain and a party of hands cut the lanyards of the shrouds and the stays
with axes until it fell clear. In a quiet sea and with time to spare a careful captain might save
spars and sails by getting the wreck alongside and aboard; in action it was cut away at once.

A stay shot away left the mast standing only on its shrouds and backstays. The remedy was a
**preventer**: a hawser or spare rope set up quickly in the stay's place, then the stay knotted or
spliced at leisure. Until the preventer was set up, the officers eased the mast by taking in its
light sails.

## The model

1. **A drag over the side** (`ShipState.dragging`, read by `stepShip`): any number of things in the
   water fast to her, each at a point of her hull (body axes, m) with a drag area (Cd·A, m²). Each
   pulls against the water's flow past that point, ½·ρ·CdA·|w|·w, with the moment that makes about
   her centre. One mechanism, kept general so a tow can use it later (`towing.md`).
2. **The wreck** (`src/orders/wreck.ts`): when a lower mast, topmast or the bowsprit is lost for
   real, its wreck goes over the side:
   - **Real only.** The wind always; shot only when the level's damage is real (`world.damage`).
     A mast ruled away by the umpires is notional and leaves no wreck, so the sham fight is unchanged.
   - **Where:** to leeward, the side she heels to (by the wind's side when she is upright); the
     bowsprit's under her bows; each at its mast's station, at her side.
   - **How big:** its drag area is a share (`WRECK_SHARE`, 5%, ESTIMATE) of the canvas on the
     sections lost, times a flat plate's 1.2, with a little for the spars. A fallen topgallant mast
     hangs in the rigging and drags nothing.
3. **Cut away by the boatswain's party:** at once, unasked, as in action (the period's practice).
   Twelve men (ESTIMATE) are drawn from the sail trimmers at quarters, or the watch (`parties.ts`).
   A topmast's wreck takes 5 minutes, a lower mast's 10 (ESTIMATES). Then the drag is gone and the
   men return. The first lieutenant says the wreck is over the side, and when it is clear.
4. **The guns masked:** guns of the wreck's side within its length aft of its mast, and a few
   metres forward, cannot be fired while it lies there.
5. **A preventer stay:** a stay shot away is first replaced by a preventer, set up in 2 minutes
   (ESTIMATE), giving back most of the mast's strength (`PREVENTER`, 0.8 of whole); the stay is
   knotted at 5 minutes as now.
6. **The master eases an unstayed mast:** while a mast stands unstayed (before its preventer), with
   light sails set on it (topgallants, royals), he asks to take them in (a finding, `stay-gone`,
   with the proposal to clew them up).
7. **The god view** draws the wreck alongside, and the frame carries it.

## Not in this plan

- The wreck pounding a hole in her side in a seaway, and saving spars and sails from the wreck: both
  are questions for the user.
- Jury masts, and bending new sails (the balance session's spares).
- New orders: the captain cannot yet say "cut away the wreck" or "save the spars"; his people cut it
  away as a matter of course. An order would need the parser's tiers and a paid re-record.

## Steps, test-first

1. The drag over the side in `stepShip`: a drag on her starboard side slows her and turns her to
   starboard; none leaves her as she was (`test/sailing/dragging.test.ts`).
2. The wreck made by a spar carried away by the wind, and by a mast shot away in real damage; none
   by the umpires' ruling; the right side and size (`test/orders/wreck.test.ts`).
3. The boatswain's party cuts it away in its time, with its men drawn and returned; the reports.
4. The guns masked.
5. The preventer stay; the master's finding for an unstayed mast.
6. The frame and the god view; the golden check (unchanged but where a mast falls for real).
