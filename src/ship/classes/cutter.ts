/**
 * The 25 ft cutter: a frigate's first cutter, a clinker-built ship's boat under two lug sails.
 * She is the boat sent ahead in working up (docs/design/the-boat-ahead.md), and the first vessel
 * in the model that is not a square-rigged ship.
 *
 * Historical figures (Steel's 1805 table of boats, folio LVII): length 25 ft, breadth moulded
 * 6 ft 10 in, depth amidships 2 ft 8 in. Spars by Steel's 1794 proportions for "launches and
 * cutters with lug-sails". A lug is a four-sided sail laced to a yard that hangs on the mast a
 * third of the way along it. These are standing lugs: the tack is made fast at the foot of the
 * mast, so the sail stays on one side of it through every tack (the user's decision, 2026-12-06).
 *
 * ESTIMATES, reasoned in docs/references/ships-boats.md (sections 2, 3 and 6): waterline length
 * and beam, draught, displacement with ten men aboard, GM, sail areas and centres of effort.
 * No period source gives a cutter's measured speeds; the calibration targets are reasoned too.
 * Hydrodynamic and rig coefficients are CALIBRATION values fitted by the sea-trials harness
 * (`npx tsx src/trials/calibrate.ts cutter`) to CUTTER_TARGETS; change them only by calibration.
 * The sail curve and the sheeting limit are a lug's, not fitted: see the rig below.
 */
import type { SailSpec, ShipClass } from "../types.ts";

/** Steel's lug: two reefs parallel with the foot, to about 70 and 45 percent of the sail. */
const LUG_REEFS = [1, 0.7, 0.45] as const;

// The fore lug is trimmed with the head group and the main lug with the spanker group: the two
// fore-and-aft groups at the ends of the ship, so each lug has its own sheet.
const sails: SailSpec[] = [
  { id: "fore-lug", name: "fore lug", mast: "fore", section: "fore-mast", kind: "fore-aft", trim: "head", area: 10, ceX: 2.0, ceZ: 2.0, reefFactors: LUG_REEFS, lug: true },
  { id: "main-lug", name: "main lug", mast: "main", section: "main-mast", kind: "fore-aft", trim: "spanker", area: 12.5, ceX: -0.5, ceZ: 2.2, reefFactors: LUG_REEFS, lug: true },
];

/**
 * The jolly boat sails as this class with a drag at her middle (m², area times coefficient) that slows her on
 * every point of sail and leaves her pointing as high: "a small sea anchor dragging to make her an inferior
 * boat" (the user, 2026-12-11). It drags along her keel only (`Drag.keel`): a drag against her leeway as
 * well left her sagging 40° to leeward close-hauled. ESTIMATE, set so that she makes 80 to 90 percent of the
 * cutter's speed (test/orders/jolly-boat.test.ts); being slower she makes a few degrees more leeway
 * close-hauled. Until a 16 ft boat of her own is built in the shipyard.
 */
export const JOLLY_DRAG = 0.05;
/** The sloop's second cutter, of 18 feet: two of the five feet from the jolly boat's length to the first cutter's (all-her-boats.md). ESTIMATE. */
export const SECOND_CUTTER_DRAG = 0.03;

/**
 * The launch (anchoring.md, Decided here 23) sails as this class with a heavier drag: a beamy, deep boat built to
 * carry an anchor and its cable or a ton of water, a slow sailer and a slow pull. ESTIMATE: half as much again as
 * the jolly boat's. Her pace laden under oars is the laying out's own (orders/anchors.ts, LAY_OUT).
 */
export const LAUNCH_DRAG = 0.08;

export const CUTTER: ShipClass = {
  id: "cutter",
  name: "25 ft cutter (a frigate's first cutter, two lug sails)",
  notes: "A ship's boat: clinker built, eight oars, two standing lugs. Ten men: a midshipman, a coxswain and eight hands.",
  sources: [
    "docs/references/ships-boats.md (Steel 1794 and 1805; Boyd 1860; Luce 1868; the estimates and their reasoning)",
    "docs/design/the-boat-ahead.md",
  ],
  historical: {
    lengthFt: 25,
    breadth: "6 ft 10 in",
    depthAmidships: "2 ft 8 in",
    mainMast: "18 ft 9 in",
    foreMast: "16 ft 8 in",
    oars: 8,
  },
  guns: 0,
  complement: 10,
  boat: true,
  hull: {
    lwl: 6.9, // estimate (a tenth less than her length, for the rake of stem and transom)
    beam: 1.85, // estimate, on the waterline (2.08 m moulded at the gunwale)
    draught: 0.45, // estimate, to the bottom of the keel, loaded
    displacement: 1600, // estimate, kg: boat 650, gear 100, ten men 750, stores 100
    gm: 0.8, // estimate (ships-boats.md: 0.8 to 0.9 m with the crew sitting low)
    resistanceCoeff: 30, // calibration, at its lower bound (skin friction on about 8.5 m² of wetted surface gives 25 to 40)
    waveCoeff: 108.1, // calibration: the wall at her hull speed, 6.4 knots, in smooth water
    lateralCoeff: 782.7, // calibration (a hull this shallow has little grip: theory gives 330 or more)
    inducedDrag: 0.05,
    crossflowCoeff: 555,
    clrX: 0.85, // centre of hull lift forward of midships, a little ahead of the sails' centre
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    // About her true radius of gyration. With the yaw damping below, her turn settles in 0.6 s
    // at hull speed, which the half-second step can follow (test/ship/cutter.test.ts).
    yawGyration: 2.0,
    foulFactor: 1.35,
    seawayCoeff: 21.24, // calibration, from a first figure by scaledSeawayCoeff: a twelfth of the frigate's 268
  },
  // Rudder about 0.25 m² some 3.2 m abaft the centre: ½ρ·A·(dCL/dδ)·lever ≈ 700 N·m per (m/s)²
  // per radian. Damping set so that with the helm hard over at 4 knots she turns at about 10°
  // a second, a circle some three lengths across. With three times this damping (the first
  // figure) she turned at 4° a second and lost her way before she was head to wind.
  rudder: { maxAngle: 35, rate: 15, coeff: 700, yawDamping: 3000, yawDampingQuad: 20_000 },
  rig: {
    squareLimit: 34, // she has no square sails; the figure is unused
    // A lug is a looser sail than a jib or a spanker: it cannot be sheeted closer than about two
    // points to the centreline, and it lifts and shakes when the wind is finer than a point on
    // it. These two figures set how high she points: with the frigate's fore-and-aft curve she
    // made 3 knots heading four points off the wind, which no lug boat does.
    foreAftLimit: 22,
    cnSquare: [[0, 0], [10, 0.3], [20, 0.6], [30, 0.85], [45, 1.05], [60, 1.15], [90, 1.3]],
    cnForeAft: [[0, 0], [12, 0.05], [19, 0.6], [26, 1.0], [33, 1.15], [40, 1.2], [90, 1.25]],
    windageArea: 4.381,
    windageHeight: 1,
    efficiency: 1.8, // calibration, at its upper bound: see the note on CUTTER_TARGETS
    braceRate: 3,
    sheetRate: 10,
    leeSheets: true,
    // Running, her lugs are set one each side (T51): the fore lug out away from the main.
    gooseWing: { group: "head", of: "spanker" },
  },
  // An open boat is in danger from about 20° of heel, long before a mast would go: the ratings
  // are set high so that her limit is her stability, which the boat's officer must respect.
  sections: [
    { id: "fore-mast", mast: "fore", level: 0, ratedWindKn: 32 },
    { id: "main-mast", mast: "main", level: 0, ratedWindKn: 32 },
  ],
  sails,
  presets: {
    "bare poles": [],
    "double-reefed fore lug": [{ sail: "fore-lug", reef: 2 }],
    "double-reefed lugs": [{ sail: "fore-lug", reef: 2 }, { sail: "main-lug", reef: 2 }],
    "reefed lugs": [{ sail: "fore-lug", reef: 1 }, { sail: "main-lug", reef: 1 }],
    "reefed main lug": [{ sail: "fore-lug" }, { sail: "main-lug", reef: 1 }],
    "both lugs": [{ sail: "fore-lug" }, { sail: "main-lug" }],
  },
  // ships-boats.md: full sail to force 4; a reef in the main at force 5; two reefs in force 6,
  // beyond which a boat is not sent away. The last rung is the fore lug alone, not the main:
  // under the main lug alone all her sail is abaft her centre of lateral resistance, and she
  // will not bear away, lies in irons after missing stays, and makes 1.5 knots close-hauled.
  // Under the fore lug alone she cannot work to windward, but she reaches, runs and wears.
  sailLadder: ["both lugs", "reefed main lug", "reefed lugs", "double-reefed lugs", "double-reefed fore lug", "bare poles"],
};
