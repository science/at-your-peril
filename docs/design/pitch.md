# Pitch in the sea state

**Status:** the user's go-ahead in the evening run of 2026-12-10, as the first part of the first
command's G2 (`the-first-command.md`, phase 1, step 7) and the ground for bow and stern chasers
(`chasers.md`). The user: "this is big because it means the whole game has to have pitch as well as
roll. So try to keep it simple." Questions: `docs/review/evening-questions.md`, "Pitch".

## Why

Every gun today is a broadside gun, laid on the roll (`src/sailing/roll.ts`, `firing.ts`). A chase
gun points along the ship, so the roll swings it sideways a little, while her pitch lifts and drops
its muzzle. To lay a chaser the game needs the pitch the way it has the roll: an angle, its rate,
how far she pitches either way, and her period.

## The model: kept as simple as the roll

The roll is a pure function of the time, the ship and the sea, with a phase fixed by her id. It
keeps no state, draws on no chance, and the sailing forces do not feel it (decision log,
2026-12-06). **Pitch is built the same way**, in `src/sailing/pitch.ts`, so it changes nothing that
is in the game now. The sailing step does not feel it either: the hull's added resistance in a head
sea already stands for what pitching costs her in speed (`src/sea/effects.ts`).

1. **Her period is the sea's.** A ship pitches mostly at the period she meets the waves, not at a
   period of her own: her pitch is heavily damped, unlike her roll. The game has one sea period
   already, the one that knocks her head about (`seaYawSpectrum` in `src/sea/effects.ts`: 4 s, and
   4√H s in a sea of H metres). Pitch takes the same period. How fast she runs into or away from the
   waves (the encounter period) is left out.
2. **How far she pitches is the waves' slope, cut down for her length.** Deep-water waves of period
   T are g·T²/2π long (λ). Their steepest slope is π·H/λ radians either way. A boat short beside
   the wave rides its slope; a ship as long as the wave or longer spans crest and trough, and pitches
   less. Her pitch is that slope times min(1, λ / (1.5·L)), L her waterline length. The Apollo
   (42 m) pitches about 5° either way in a 2 m sea, and the 8 m cutter rides the full 7°.
3. **Most head or stern to the sea, least with it on the beam:** a third of the head-sea pitch with
   the sea abeam. The sea runs from the wind's direction, as everywhere else in the game.
4. **Never more than 12° either way** (ESTIMATE).
5. **It wanders,** growing and dying away over some seven pitches, as the roll does over nine
   rolls; and each ship's phase is her own, drawn from her id, so no two ships pitch together, and a
   ship's pitch keeps no step with her roll.
6. **Sign:** positive is bow up.

## Sources and estimates

- The deep-water wave length, λ = g·T²/2π, and the wave slope, π·H/λ, are standard wave theory.
- That ships pitch at the encounter period, mostly in head seas, and most when the wave is about as
  long as the ship, is standard seakeeping. The cut for length, λ/(1.5·L), is an ESTIMATE shaped to
  that, and so are the third abeam and the 12° most. No period figure for a frigate's pitch was
  found; Douglas's figures are for the roll.

## Where it shows

- The god view's frame and the captain's frame carry it beside the roll (`pose.pitch`, `pitch`).
- The captain's view from the quarterdeck (`tools/deck`) pitches her deck as it rolls it.
- The chasers lay on it (`chasers.md`).

## Steps, test-first

1. `pitchAt` (`test/sailing/pitch.test.ts`): none in a smooth sea; more in a bigger sea; most head to
   the sea; a boat more than a frigate; never over the most; the sea's period; the rate the angle's
   change; each ship her own phase.
2. The frames carry it; the deck view pitches. The golden check's printed lines must not change
   (its hashes will, since the frames carry a new field).
