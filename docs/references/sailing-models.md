# Sailing Models: Research Notes

Researched 2026-12-03 for milestone 1 (`docs/design/milestone-1-a-ship-that-sails.md`).
**Secondhand** marks figures reported by a forum poster or summarised rather than read in full.
Verify those before tuning.

## Conclusion

No open-source velocity prediction program (VPP) models square rig. The best open model,
Python-VPP, covers fore-and-aft yachts only. We therefore write our own small **coefficient-based
3-DOF force model**:

- sail drive and side-force coefficients as functions of apparent wind angle, one table per
  sail type
- hull resistance, and lateral resistance that produces leeway
- first-order (Nomoto-style) yaw response to the rudder

The coefficients are **calibrated so that steady-state "sea trials" in the simulation reproduce
target polars** built from the historical figures below. We borrow formula structure where
licences allow; the numbers are our own.

## Sources

### Python-VPP (Marin Lauber): MIT licence

https://github.com/marinlauber/Python-VPP

- A "3-DOF Velocity Prediction Program based on the ORC aero and hydro dynamic models".
- Maximises boat speed at each true wind speed and angle over speed, heel, leeway, sail
  flattening and reefing, subject to force and moment equilibrium (SLSQP solver).
- Its sails are a main, jib and spinnaker; its appendages are a keel and rudder. **No square
  sails and no yard bracing.**
- Useful to us as a reference for how forces are broken down (apparent-wind triangle, hull
  resistance components, leeway from lateral lift, heel equilibrium). The MIT licence allows
  porting individual formulas with attribution. It cannot generate our polars directly.

### Szymański & Specht, "Selected issues of optimising parameters on square riggers to maximise speed"

*Journal of Navigation* 76(2–3), 2023, pp. 153–180, open access (CC BY 4.0).
https://www.cambridge.org/core/journals/journal-of-navigation/article/selected-issues-of-optimising-parameters-on-square-riggers-to-maximise-speed/783FD78DE365F79DC6C5DA209CF6A971

- The dead angle for a square-rigger is "at least 60°", against under 40° for a Bermuda rig.
- Secondhand (summary), for the modern sail-training ship *Dar Młodzieży*: closest course "at
  least 6 points plus the drift (about 75°)". Yard angle to the centreline no less than 3 points
  (~34°). Minimum bracing to the apparent wind 2 points, optimum ~27°. Spread between the lowest
  and highest yard 1–3 points. Nominal speed under sail ~12 kn (modern training ships) and
  ~17 kn (clippers such as *Ariel*).
- Secondhand: "as many sails as possible should be set", limited mainly by stability. Excess
  heel adds drag. Running downwind, the after sails blanket the forward ones.
- Equations used: dynamic pressure q = ½ρV²; aerodynamic force T = q·S·C; wind profile with
  height using exponent 1/7.
- *Use:* the yard-angle limit plus the minimum bracing angle explain the dead angle physically
  (3 points + 2 points ≈ 56° apparent, more once leeway and true-wind geometry are added).
  We model it that way rather than hard-coding a no-go zone.

### Period frigate performance figures (secondhand)

Quoted in the "A Painted Ocean" sailing-model thread (https://itch.io/t/601246/sailing-model-feedback-thread),
attributed to an 1828–29 Russian Black Sea Fleet report on a 44-gun frigate:

| Wind (Beaufort) | Close-hauled | Beam reach | Broad reach | Running | Heel |
|---|---|---|---|---|---|
| Force 5 | 7 kn | 9.5 kn | 11 kn | 8 kn | 11° |
| Force 7 | 4 kn | — | — | — | 7° |

- Tacking took ~2 min at force 5 and ~3 min at force 7. Wearing took ~2.5 min at force 5.
- Sail carried: all plain sail at force 5 off the wind. At force 7: courses, double-reefed
  topsails, topgallants and fore staysails.
- Hull drag from the same thread: Froude's *Greyhound* towing trials give drag of roughly
  88·V² lbf (V in knots) for that hull.
- The thread's developer estimates it takes at least 330 s to lose 0.5 m/s after sails are
  taken in. A heavy ship carries way for a long time. *Not adopted as a target:* with
  quadratic resistance a ship coasting from 10 kn loses 0.5 m/s in well under a minute and
  halves her speed in about 110 s (calibrated Apollo). The 330 s figure fits only at low speed.
- Tests use 80–300 s for the halving time from 10 kn.

These figures are the **initial calibration targets** for a heavy frigate.

### Polar processing: Dannenberg, Schüler & Schürmann (2022)

"A Data Processing Framework for Polar Performance Diagrams", *Applied Sciences* 12(6), 3085.
https://www.mdpi.com/2076-3417/12/6/3085 (Python package `hrosailing`).

- *Use:* a polar is a table of speed by true wind angle and true wind speed. The best course to
  windward (VMG) comes from the convex hull of a polar slice. The sailing master uses this to
  choose tacking angles when ordered to "beat up to" a point.

### Steering: the Nomoto model

First-order yaw response, T·ṙ + r = K·δ (r = yaw rate, δ = rudder angle). It is standard for
course-keeping and adequate at small rudder angles; a second-order model captures overshoot.
K and T are normally identified from zig-zag trials. For a sailing ship we scale rudder
effectiveness with speed squared (no steerage way at zero speed) and add the yaw moment from
sail balance. References: Nomoto (1957); summary in https://arxiv.org/pdf/2611.30600.

### Wind and sea: the Beaufort scale

NOAA Weather Prediction Center table, forces 0–12, with wind in knots and probable wave height:
https://www.wpc.ncep.noaa.gov/html/beaufortbody.html. Example: force 6 is 22–27 kn with 3–4 m
waves. Wave heights are for open ocean once the sea is fully developed, so we add a build-up
lag. Wind figures are 10-minute means at 10 m height.

**Beaufort's 1806 definitions** for forces 5–9 name the canvas a well-conditioned man-of-war
could just carry "in chase, full and by": 5 royals; 6 single-reefed topsails and topgallant
sails; 7 double-reefed topsails, jib, etc.; 8 treble-reefed topsails; 9 close-reefed topsails
and courses. (10: close-reefed main topsail and reefed foresail; 11: storm staysails; 12: no
canvas.) Source: the historical column of the Beaufort scale as commonly reproduced, e.g.
https://en.wikipedia.org/wiki/Beaufort_scale. *Use:* spar strengths are set so each force's
canvas holds close-hauled at the top of that force and is overpressed at the top of the next
(`test/sailing/rig.test.ts`).

### Studding sails: Steel (1794)

David Steel, *The Elements and Practice of Rigging and Seamanship* (1794), tables of the
standing and running rigging by rate (columns 110–74, 64, 50–36, 32–28, 24, 22–20 and 18–14
guns). A scan of the tables: https://sobco.com/ship_model/steel-tables-1794.pdf. Studding-sail
halliards (inner and outer) appear among the running rigging, so every rate down to sloops,
the 36-gun band included, was rigged for studding sails. The OCR of the scan is too garbled to
read the sizes or the sail dimensions; the sail areas in `apollo.ts` are therefore estimates.
Lower studding sails were set from the fore yard only. The main yard had none, because its
boom would foul the boats stowed in the waist. *Use:* the Apollo class's five studding-sail
pairs and the `all sail` plan. Still to read: Steel's sailmaking tables, for the real
dimensions, and Lees, *The Masting and Rigging of English Ships of War 1625–1860*.

Modelled behaviour (`src/sailing/step.ts`, `studdingDraw`): none forward of 75° apparent, the
weather side alone from 95° to 125°, both sides from 155°. Running, the main's studding sails
becalm the fore's in part; the plain sail does not. With the estimated areas the gain at 13 kn
true is about 0.6 kn running (6.0 → 6.6), 0.4 kn on the quarter, and nothing forward of the
beam. At 19 kn it is about 0.9 kn running.

### Leeway allowance by sail carried (secondhand)

A traditional navigator's rule, reported secondhand from Kenealy, *Boat Sailing in Fair
Weather and Foul* (Project Gutenberg #55846; the text could not be fetched to verify, HTTP
503): close-hauled, about 1 point of leeway with topgallant sails handed, about 2 points under
close-reefed topsails, more as sail is reduced further. *Use:* the force 7 leeway target (14°
± 6°, i.e. between 1 and 2 points). Verify against Hamilton Moore or Norie when possible.

### Simple-physics references (low direct use)

- https://sdat2.github.io/sailing-upwind: one-sail dinghy force balance with no leeway. A
  textbook sanity check only.
- https://github.com/nsmoly/SailingSim and https://kodendaal.github.io/basic_sailing_game:
  game-grade apparent-wind models, with no leeway modelling.
- "A Painted Ocean" (proprietary): models each sail as a wing with lift and drag coefficients
  "tweaked until it seems reasonable", plus ray-based blanketing between sails. Confirms the
  coefficient-per-sail approach works for a game.
- Naval Action (Game-Labs) claims tacking, boxhauling and yard control. Its developers note that
  "extreme realism very often is very tedious".
- The ModDB developer diary on square-rig sailing returned 403 and was not read.

## Calibration results (Apollo class, milestone 1.7)

- All targets within tolerance, every trial started from 6 kn (`CALIBRATION_START_KN`):
  F5 close-hauled 6.9 kn, beam 9.5, broad 10.9, running 8.5; heel 11.5°; leeway 5.2°;
  F7 close-hauled 4.5 kn at 18° leeway.
- A seaway added-resistance coefficient (`hull.seawayCoeff`, ≈ 268) carries most of the speed
  loss at force 7. Without it the ship made 8.5 kn there; with only the speed target, the fit
  reached 4 kn by stalling the hull at 22° leeway, which the force 7 leeway target now rules out.
- **The seaway coefficient belongs to the hull it was fitted to.** Added resistance in waves
  goes as ρ·g·H²·B²/L (H the wave height, B the beam, L the waterline length). The model writes
  it as a share of still-water resistance, `seawayCoeff`·(H/L)²·`resistanceCoeff`·u². For two
  hulls to agree at one speed, the coefficient must go as B²·L / `resistanceCoeff`. A new class
  takes its first figure from `scaledSeawayCoeff(hull, APOLLO.hull)` in `src/sea/effects.ts`,
  and calibration may then refine it. The frigate's 268 becomes about 27 for a 25 ft cutter;
  used untouched it gives the boat some twenty times her resistance in a force 5 sea.
- **Drags never reverse what they oppose within one step** (`toRest` in `src/sailing/step.ts`).
  The step is explicit: each force is worked out from the speeds at the start of the half second.
  A drag that grows with the square of the speed can then exceed what stops a light hull in one
  step, throw her astern, and grow without limit (the NaN a first cutter returned). Surge
  resistance, cross-flow drag and yaw damping are each held to what brings their motion to rest.
  The Apollo never reaches the limit; her golden hashes are the same with and without it.
- `rig.efficiency` sits at its upper bound (1.5), which suggests the estimated sail areas are
  low.
- Best course to windward at force 5: 5.5 points, making good 68°. Weatherly against the
  "6 points plus drift ≈ 75°" figure, but inside the test bound (67.5°–85°).
- Hull lift stalls at 20° leeway and is gone by 60°. Below some speed, close-hauled in a gale,
  the hull cannot make enough lift without stalling; a ship that loses her way must bear away
  to gather it. That matches the period practice of keeping a ship "full" before hauling her
  wind.


## Calibration results (25 ft cutter, 2026-12-06)

- All twelve targets within tolerance, every trial started from 3 knots. Force 4, both lugs:
  close-hauled (62° off the wind) 4.2 knots with 11° of leeway and 8° of heel; beam reach 5.2;
  broad reach 5.3. Force 5 with a reef in the main: 4.3, 5.5 and 5.7. Force 3: 2.8 close-hauled,
  4.0 on a beam reach. Force 5 in smooth water under both lugs: 6.3, her hull speed.
- Best course to windward in force 4: heading 56° off the wind, making good 69°.
- Fitted: `rig.efficiency` 1.8 (upper bound), `rig.windageArea` 4.4, `resistanceCoeff` 30 (lower
  bound), `waveCoeff` 108, `lateralCoeff` 783, `inducedDrag` 0.05 (lower bound),
  `seawayCoeff` 21, `crossflowCoeff` 555. Set by hand: GM 0.8, the lug's sail curve and its
  sheeting limit of 22°, the rudder and yaw figures.
- The targets are the estimates of `ships-boats.md` section 6; no period source gives a
  cutter's measured speeds.

## Still needed (to research while tuning)

- Dimensions, displacement and sail areas for a representative RN frigate (36-gun 18-pounder
  class). Sources: Lavery, *Nelson's Navy*; Gardiner, *The Heavy Frigate* and *Frigates of the
  Napoleonic Wars*.
- Leeway figures for square-riggers close-hauled. Working assumption 5–10°, consistent with
  "6 points plus drift ≈ 75°".
- Turning circle and rudder data, so that Nomoto K and T can be estimated.
- Effect of coppering against a foul bottom on speed.
