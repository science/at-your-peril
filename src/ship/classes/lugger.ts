/**
 * An armed lugger: a Channel privateer of about 1800, three masts of lug sails, lent to the convoy's
 * escort in the first command (docs/design/the-first-command.md, "The convoy"). Built on the best
 * pair of measurements found for one, the Boulogne privateer *Bon Marcel* of 1809, later HMS
 * *Defender* (docs/references/first-command-ships.md, 3.1): French figures 20.4 m long, 18.0 m keel,
 * 5.25 m beam, 2.44 m draught, 120 t displacement; British 65 ft overall, 17 ft 2½ in beam, 139 bm;
 * 14 guns and 60 men as a privateer. Her captor called her "one of the fastest sailers out of
 * Boulogne". The NMM holds her lines with a table of masts and spars (ZAZ4734), not yet read.
 *
 * The rig (first-command-ships.md, 3.3): three pole masts, fore, main and mizzen, with standing lugs
 * (the tack fast at the mast, as the game's cutter's), topsails over the fore and main lugs, a jib on
 * a running bowsprit, the mizzen sheeted to an outrigger over the stern. A lug is trimmed as a
 * fore-and-aft sail, with the cutter's curve: it cannot be sheeted as close as a jib.
 *
 * ESTIMATES (marked where they stand): waterline, mean draught, every sail's area and centre (the
 * research's shares of 480 m², within its 400 to 600 for a heavily canvassed war lugger: the main lug 40%, the fore
 * lug a third, the mizzen and the two topsails a tenth each, the jib the rest), the guns' places. Hull and
 * rig coefficients are CALIBRATION values (src/trials/calibrate.ts `lugger`, LUGGER_TARGETS).
 *
 * Trim groups: the game has the frigate's six. The fore lug, fore topsail and jib are the head group;
 * the main lug and main topsail the stay group; the mizzen lug the spanker group (the S6 audit).
 */
import { feet } from "../../core/units.ts";
import { armament } from "../guns.ts";
import type { SailSpec, ShipClass } from "../types.ts";
import { CUTTER } from "./cutter.ts";
import { steelTackle } from "../ground-tackle.ts";

/** Two reefs parallel with the foot, as Steel's lug, and a third for the big main lug (ESTIMATE). */
const LUG_REEFS = [1, 0.75, 0.55, 0.4] as const;
const NO_REEFS = [1] as const;

// 480 m² in all (T141 part 2, the user's choice 2026-12-20; was 435): within the research's 400 to 600 for a war
// lugger "heavily canvassed", each sail raised in the same proportion.
const sails: SailSpec[] = [
  { id: "fore-lug", name: "fore lug", mast: "fore", section: "fore-lower", kind: "fore-aft", trim: "head", area: 160, ceX: 5.5, ceZ: 7.5, reefFactors: LUG_REEFS, lug: true },
  { id: "fore-lug-topsail", name: "fore topsail", mast: "fore", section: "fore-top", kind: "fore-aft", trim: "head", area: 22, ceX: 6.3, ceZ: 15, reefFactors: NO_REEFS },
  { id: "main-lug", name: "main lug", mast: "main", section: "main-lower", kind: "fore-aft", trim: "stay", area: 192, ceX: -1.0, ceZ: 8, reefFactors: LUG_REEFS, lug: true },
  { id: "main-lug-topsail", name: "main topsail", mast: "main", section: "main-top", kind: "fore-aft", trim: "stay", area: 26, ceX: -0.2, ceZ: 16, reefFactors: NO_REEFS },
  { id: "mizzen-lug", name: "mizzen lug", mast: "mizzen", section: "mizzen-lower", kind: "fore-aft", trim: "spanker", area: 49, ceX: -9.0, ceZ: 5.5, reefFactors: LUG_REEFS, lug: true },
  { id: "jib", name: "jib", mast: "bowsprit", section: "bowsprit", kind: "fore-aft", trim: "head", area: 31, ceX: 11, ceZ: 5.5, reefFactors: NO_REEFS },
];

export const LUGGER: ShipClass = {
  locker: "few",
  id: "lugger",
  name: "armed lugger (a Channel privateer, three lug masts)",
  // Her cabin, aft under her deck: an ESTIMATE from the deck plans (docs/references/chart-work.md).
  cabin: { seconds: 5, withinHail: true },
  notes: "After the Boulogne privateer Bon Marcel (1809, later HMS Defender). A privateer of 8 to 10 guns and some 50 men.",
  sources: [
    "docs/references/first-command-ships.md (section 3: Demerliac 2003, p. 247; Winfield 2008, p. 366; RMG ZAZ4734)",
    "https://en.wikipedia.org/wiki/HMS_Defender_(1809)",
  ],
  historical: {
    lengthM: 20.4,
    keelM: 18.0,
    beamM: 5.25,
    draughtM: 2.44,
    displacementT: 120,
    burthen: "139 bm (British measure); 70 tonneaux",
    armament: "14 guns as a privateer; 8 × 12-pdr carronades as HMS Defender",
  },
  guns: 8,
  complement: 50,
  // Her sweeps (docs/design/sweeps.md; ESTIMATES): twelve, two men to each, 2½ knots in a flat calm; luggers were light
  // and built to row.
  sweeps: { count: 12, menEach: 2, outSeconds: 120, inSeconds: 60, calmKn: 2.5 },
  // Eight French long 6-pounders, four a side, the plan's "8 to 10 small guns" (ESTIMATE: the places
  // spread along her waist, the sills 3 ft above the water).
  armament: armament([
    { deck: "upper", kind: "french-long-6", each: 4, fore: 5, aft: -5, sill: feet(3) },
  ]),
  // Her aftermost pair, shifted to fire over the stern when she is chased (T171; docs/references/chase-guns.md, "Luggers"):
  // the Calais privateer lugger Revanche, 16 guns and 62 men, fired "stern-chasers" on the cutter Cobourg for two hours
  // in 1798 (James). ESTIMATE: that they are these guns, a pair, and one each side of the mizzen's outrigger. None for the bow.
  chasers: [{ gun: "upper-larboard-4", port: "stern" }, { gun: "upper-starboard-4", port: "stern" }],
  // Her ground tackle (anchoring.md, M2): Steel at her 139 tons burthen.
  groundTackle: steelTackle(139),
  hull: {
    lwl: 18.5, // estimate: her keel 18.0 m and the rake of a lugger's stem
    beam: 5.0, // estimate, on the waterline (5.25 m extreme)
    draught: 2.0, // estimate, mean: the 2.44 m is taken to be aft, the keel raked
    displacement: 120_000, // the French figure, kg
    // Calibrated again 2026-12-21 for her refit (T141 part 2; score 0.15, every target met): stiffer to carry 480 m² at
    // her heel (gm 0.90 before), more induced and crossflow drag (0.34, 56,260), her windage at its floor (5.1).
    gm: 1.382, // calibration
    resistanceCoeff: 491.6, // calibration, held to FRICTION_PER_M2 on her wetted surface
    waveCoeff: 42.35, // calibration
    // A fine keel's grip (T141 part 2): 1.3 times the 2026-12-09 fit's 11,540, held, not fitted. "The clinker-built hull
    // has fine lines ... able to sail close to the wind" (first-command-ships.md, 3.1, the NMM's model).
    lateralCoeff: 15_000,
    inducedDrag: 1.002, // calibration
    crossflowCoeff: 97_440, // calibration
    // Her hull's lift centre at the cutter's proportion of her waterline (12% forward of midships), a
    // little abaft her sails' centre under plain sail: nearly neutral close-hauled in force 4, a touch of
    // weather helm under her reefed plans (test/trials/lugger-calibration.test.ts). At 1.0 m, with the
    // draft's large jib, she carried 10° of lee helm in force 4 and 29° in force 6.
    clrX: 2.5,
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    yawGyration: 5.5,
    foulFactor: 1.35,
    seawayCoeff: 76.29, // calibration
  },
  rudder: { maxAngle: 35, rate: 6, coeff: 10_000, yawDamping: 200_000, yawDampingQuad: 6_000_000 },
  // The cutter's lug curve and closest sheeting (two points). Calibrated 2026-12-09 (score 0.27), every
  // target met: efficiency at the bound, as the cutter's; little windage, for pole masts with little
  // standing rigging.
  // Not goose-winged running, as the cutter is (T51): a decked lugger's lugs are not set one each side.
  // Her lugs sheeted to 18° of the centreline (T141 part 2), where the cutter's open boat's go to 22°: a decked war
  // lugger's sheets lead to her rail and her outrigger, and she lay closer than the brig (first-command-ships.md, 3.4).
  rig: { ...CUTTER.rig, foreAftLimit: 18, gooseWing: undefined, windageArea: 3, windageHeight: 6, efficiency: 1.8, sheetRate: 6 },
  sections: [
    { id: "fore-lower", mast: "fore", level: 0, ratedWindKn: 30 },
    { id: "fore-top", mast: "fore", level: 1, ratedWindKn: 22 },
    { id: "main-lower", mast: "main", level: 0, ratedWindKn: 30 },
    { id: "main-top", mast: "main", level: 1, ratedWindKn: 22 },
    { id: "mizzen-lower", mast: "mizzen", level: 0, ratedWindKn: 30 },
    { id: "bowsprit", mast: "bowsprit", level: 0, ratedWindKn: 33 },
  ],
  sails,
  presets: {
    "bare poles": [],
    "fore lug and mizzen": [{ sail: "fore-lug", reef: 2 }, { sail: "mizzen-lug", reef: 2 }],
    "close-reefed lugs": [{ sail: "fore-lug", reef: 3 }, { sail: "main-lug", reef: 3 }, { sail: "mizzen-lug", reef: 3 }],
    // The jib comes off with the second reef, the running bowsprit run in (ESTIMATE): left set, it is never
    // reefed and outweighs the reefed lugs, and she carried lee helm.
    "double-reefed lugs": [{ sail: "fore-lug", reef: 2 }, { sail: "main-lug", reef: 2 }, { sail: "mizzen-lug", reef: 2 }],
    "reefed lugs": [{ sail: "fore-lug", reef: 1 }, { sail: "main-lug", reef: 1 }, { sail: "mizzen-lug", reef: 1 }, { sail: "jib" }],
    lugs: [{ sail: "fore-lug" }, { sail: "main-lug" }, { sail: "mizzen-lug" }, { sail: "jib" }],
    "plain sail": [{ sail: "fore-lug" }, { sail: "main-lug" }, { sail: "mizzen-lug" }, { sail: "jib" }, { sail: "fore-lug-topsail" }, { sail: "main-lug-topsail" }],
  },
  sailLadder: ["plain sail", "lugs", "reefed lugs", "double-reefed lugs", "close-reefed lugs", "fore lug and mizzen", "bare poles"],
};
