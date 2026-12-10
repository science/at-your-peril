# The Shipyard: Building a New Class of Vessel

How a new class of vessel is added to the game, so that each one is built the same way and
checked before she sails. Planned in `the-first-command.md` (items S1 to S8); this page is the
class sheet that plan calls for (S1). The game will need many classes, each as close as the
sources allow to a historical one.

## What a class is

A class is one TypeScript file in `src/ship/classes/`, exporting a `ShipClass`
(`src/ship/types.ts`). Every figure in it is one of three kinds, and the file says which:

- **Historical:** from a source, named in the class's `sources` and in a comment beside the figure
  (the class's `historical` record holds the headline figures: gundeck, beam, burthen, armament).
- **Estimate:** reasoned from sources but not stated by any, marked `ESTIMATE` with the reasoning
  (a spar scaled by Steel's rules, a sail area from a sister class).
- **Calibration:** a hull or rig coefficient fitted by `src/trials/calibrate.ts` so that the class
  sails to her targets. Changed only by calibrating again.

## The fields, and where each comes from

- **`id`, `name`, `notes`:** the class's name as the period wrote it, and a line on what she was.
- **`sources`, `historical`:** the research note in `docs/references/` that holds her figures, and
  the pages it cites.
- **`guns`, `complement`:** her rate (guns rated, carronades not counted) and her men.
- **`armament`:** every gun by deck and side, built from runs with `armament()`
  (`src/ship/guns.ts`): each run's kind (from `GUN_KINDS`), guns a side, the ports' places fore and
  aft and the height of their sills. A kind not in `GUN_KINDS` is added there first, with its shot,
  crew, carriage and range table, sourced.
- **`boats`:** the boats she carries; a boat used as a vessel names her own class in `vessel`.
- **`hull`:** waterline length, beam, draught and displacement from the sources (displacement is
  rarely recorded: scale a sister's by the tons burthen); stability (`gm`) and the resistance and
  lift coefficients by calibration.
- **`rudder`:** a sister's, scaled by length times draught for the area and by length for the
  lever.
- **`rig`:** how close her yards and sheets come to the centre line, her normal-force tables, her
  windage, the crew's bracing and sheeting rates; efficiency and windage area by calibration.
- **`sections`:** every spar that can carry away (lower mast, topmast, topgallant mast, bowsprit,
  jib-boom), each with the apparent wind at which full sail on it reaches its strength, and its
  strength against a load from ahead.
- **`sails`:** every sail with its mast, spar, kind (square or fore-and-aft), trim group, area,
  centre of effort (forward of midships and above the water) and reefs. Studding sails are marked;
  a boat's lugs are marked.
- **`presets`, `sailLadder`:** her named sail plans, and the order sail is shortened in as the
  wind rises.

## The steps

1. **Research.** A note in `docs/references/` with every figure the fields above need, each with
   its source, and the gaps said plainly. No measured speeds survive for most classes, so the note
   gathers what the period said of her sailing ("fast and weatherly", "crank").
2. **The class file,** each figure marked historical, estimate or calibration. A first fit can
   start from a sister's coefficients scaled to her size, as the Thames class started from the
   Apollo's.
3. **The checks:** `validateClass` (`src/ship/validate.ts`) must return no faults. It checks the
   hull's figures are positive; every sail is on a spar of its own mast, with its centre over the
   ship and above the water; every preset and the ladder name real sails and plans, and the ladder
   takes in sail at every step; every gun is of a known kind, has its fellow across the deck (one
   crew fights both), and has its port within her length and above the water; and she has men
   enough to fight one side. `test/ship/classes.test.ts` runs it on every class in service.
4. **Targets** in `src/trials/targets.ts`: speeds, heel and leeway on given points of sail in given
   winds. Where none survive, a documented sister's scaled by Froude's law (speeds as the square
   root of the length), and the period's words as bounds; every target is labelled with where it
   came from.
5. **Her sea trials** in `CALIBRATIONS` (`src/trials/calibrate.ts`): her targets, the coefficients
   to fit with their bounds, the speed each trial starts from, and the wind and sail plan her polar
   is drawn for. `test/trials/shipyard.test.ts` fails for a class in service without them. Wrap her
   coefficients in `withFriction(params, cls)`: it bounds her hull friction to within a tenth of
   the frigates' figure per square metre of wetted surface (`FRICTION_PER_M2`, wetted surface by
   `wettedSurface` in `src/ship/hull.ts`), which the same test checks for every decked class.
   Skin friction is the same for every bottom of the period, and it is what sets her speed in a
   light air; left free, a fit to force 4 and 5 sets it by accident. Fit sail efficiency only for a
   rig unlike the frigate's: square sails keep her 1.5.
6. **Calibrate:** `npx tsx src/trials/calibrate.ts <class>`, then copy the fitted figures into the
   class file with the date and the score. A calibration test in `test/trials/` holds the fit, and
   her balance: the calibration holds her head and cannot see it, so the test steers her
   close-hauled across her sail ladder (`helmUnder` in `test/trials/helm.ts`) and her centre of
   lateral resistance (`clrX`) is set until the helm is within a few degrees.
7. **Into service:** add her to `SHIP_CLASSES` (`src/ship/classes/index.ts`).
8. **Her sail tables:** `npx tsx src/trials/sail-table.ts <class>` (about twelve minutes for a
   frigate). `test/trials/sail-table.test.ts` fails for a class in service without a current table.
9. **Her report:** `npm run trials -- <class>` prints the calibration against the targets and a
   polar. Read it: a class that meets her targets can still sail oddly elsewhere.
10. **Her crew:** a class whose rig differs from a ship's (a brig, a lugger) is run through the crew's
    tests; what breaks is listed in `the-first-command.md`, S6.

## Still to come

- **S8, armament variants** (built 2026-12-09): each gun kind's weight (`GunKind.weightCwt`), and
  `refit(cls, guns, named)` in `src/ship/refit.ts`, which re-arms a class and moves her
  displacement and stability by the guns' weight and height. A refitted class has no sail table of
  her own yet: the master keeps her speed by eye.
- **S6, the crew for any rig:** sails named by their role, so the crew can work a brig or a lugger.
