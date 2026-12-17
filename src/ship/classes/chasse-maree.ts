/**
 * A chasse-marée: the common decked coaster of southern Brittany, lug-rigged, built in great numbers
 * at Auray and Vannes; the merchantmen of the first command's convoy (docs/design/the-first-command.md,
 * "The convoy"; docs/references/first-command-ships.md, section 4).
 *
 * No dimensions of a chasse-marée of about 1800 were found, nor a plan. The figures are the research's
 * recommendation for a vessel of about 40 tonneaux (4.1): 15 to 16 m long, 4.6 m broad, 2.0 m draught
 * laden, 60 to 70 t laden, five or six men, 150 to 200 m² of sail on two or three lug masts with a fore
 * and main topsail and a jib. The proxies behind it: the replica *Corentin* (17.2 m, 4.96 m, 69 t, built
 * from mid-nineteenth-century plans) and the Dieppe privateer *Adolphe* of 43 tonneaux (17.86 m, 4.26 m,
 * 1.95 m, 70 t), a merchant hull of the same tonnage being fuller and shorter.
 *
 * The rig is the armed lugger's (lugger.ts) at a smaller scale: three masts, the third a small mizzen
 * (the *tapecul*) sheeted to an outrigger, standing lugs, topsails over the fore and main lugs, a jib on
 * a running bowsprit. Every sail's area and centre is an ESTIMATE, the lugger's shares scaled to 180 m².
 * Hull and rig coefficients are CALIBRATION values (src/trials/calibrate.ts `chasse-maree`,
 * CHASSE_MAREE_TARGETS: the cutter's scaled by Froude's law, a tenth slower for her cargo).
 *
 * Trim groups as the lugger's: the fore lug, fore topsail and jib the head group; the main lug and main
 * topsail the stay group; the mizzen lug the spanker group (the S6 audit).
 */
import type { SailSpec, ShipClass } from "../types.ts";
import { CUTTER } from "./cutter.ts";
import { steelTackle } from "../ground-tackle.ts";

/** Two reefs parallel with the foot, and a third for a blow (ESTIMATE), as the lugger's. */
const LUG_REEFS = [1, 0.75, 0.55, 0.4] as const;
const NO_REEFS = [1] as const;

const sails: SailSpec[] = [
  { id: "fore-lug", name: "fore lug", mast: "fore", section: "fore-lower", kind: "fore-aft", trim: "head", area: 60, ceX: 4.2, ceZ: 5.7, reefFactors: LUG_REEFS, lug: true },
  { id: "fore-lug-topsail", name: "fore topsail", mast: "fore", section: "fore-top", kind: "fore-aft", trim: "head", area: 8, ceX: 4.8, ceZ: 11.4, reefFactors: NO_REEFS },
  { id: "main-lug", name: "main lug", mast: "main", section: "main-lower", kind: "fore-aft", trim: "stay", area: 72, ceX: -0.8, ceZ: 6.0, reefFactors: LUG_REEFS, lug: true },
  { id: "main-lug-topsail", name: "main topsail", mast: "main", section: "main-top", kind: "fore-aft", trim: "stay", area: 10, ceX: -0.2, ceZ: 12, reefFactors: NO_REEFS },
  { id: "mizzen-lug", name: "mizzen lug", mast: "mizzen", section: "mizzen-lower", kind: "fore-aft", trim: "spanker", area: 18, ceX: -6.8, ceZ: 4.2, reefFactors: LUG_REEFS, lug: true },
  { id: "jib", name: "jib", mast: "bowsprit", section: "bowsprit", kind: "fore-aft", trim: "head", area: 12, ceX: 8.3, ceZ: 4.2, reefFactors: NO_REEFS },
];

export const CHASSE_MAREE: ShipClass = {
  locker: "few",
  id: "chasse-maree",
  name: "chasse-marée (a Breton coaster of about 40 tonneaux, three lug masts)",
  // Her cabin, aft under her deck: an ESTIMATE from the deck plans (docs/references/chart-work.md).
  cabin: { seconds: 5, withinHail: true },
  notes: "A decked merchant coaster of southern Brittany: wine and brandy, wheat and flour, salt, canvas and naval stores for Brest. Five or six men; unarmed.",
  sources: [
    "docs/references/first-command-ships.md (section 4: the coasting trade's tonnages and crews; the Corentin and Adolphe as proxies)",
  ],
  historical: {
    burthen: "about 40 tonneaux (the mean of vessels bound for Brittany, 43 tonneaux in 1787)",
    crew: "five: a master, three seamen and a boy",
    dimensions: "none found for 1800; recommended 15 to 16 m long, 4.6 m beam, 2.0 m draught laden",
  },
  guns: 0,
  complement: 6,
  // Her ground tackle (anchoring.md, M2): a coaster of about 40 tonneaux: two bowers and a kedge (ESTIMATE).
  groundTackle: steelTackle(40),
  hull: {
    lwl: 14, // estimate: 15.5 m long, less the rake of stem and stern
    beam: 4.4, // estimate, on the waterline (4.6 m extreme)
    draught: 1.9, // estimate, mean, laden
    displacement: 65_000, // estimate, kg, laden
    gm: 0.5795, // calibration: tender, laden
    resistanceCoeff: 318.2, // calibration, held to FRICTION_PER_M2 on her wetted surface
    waveCoeff: 23.42, // calibration
    lateralCoeff: 5000, // calibration, at the lower bound (LUG_PARAMS)
    inducedDrag: 0.182, // calibration
    crossflowCoeff: 70_390, // calibration
    clrX: 2.4, // 17% of her waterline forward of midships, set by her helm test (test/trials/chasse-maree-calibration.test.ts): see lugger.ts
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    yawGyration: 4.2,
    foulFactor: 1.35,
    seawayCoeff: 89.3, // calibration
  },
  // The lugger's rudder scaled to her length (force by area and lever as the cube, damping as the fourth power).
  rudder: { maxAngle: 35, rate: 6, coeff: 4_300, yawDamping: 66_000, yawDampingQuad: 2_000_000 },
  // Calibrated 2026-12-09 (score 0.13), every target met, with the efficiency at its upper bound: with
  // 180 m² on 65 t she has much less sail for her weight than the lugger, and the cutter's speeds scaled
  // to her length ask everything of it.
  // Not goose-winged running, as the cutter is (T51).
  rig: { ...CUTTER.rig, gooseWing: undefined, windageArea: 4.622, windageHeight: 4.5, efficiency: 1.8, sheetRate: 6 },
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
    // The jib off with the second reef, as the lugger's (ESTIMATE).
    "double-reefed lugs": [{ sail: "fore-lug", reef: 2 }, { sail: "main-lug", reef: 2 }, { sail: "mizzen-lug", reef: 2 }],
    "reefed lugs": [{ sail: "fore-lug", reef: 1 }, { sail: "main-lug", reef: 1 }, { sail: "mizzen-lug", reef: 1 }, { sail: "jib" }],
    lugs: [{ sail: "fore-lug" }, { sail: "main-lug" }, { sail: "mizzen-lug" }, { sail: "jib" }],
    "plain sail": [{ sail: "fore-lug" }, { sail: "main-lug" }, { sail: "mizzen-lug" }, { sail: "jib" }, { sail: "fore-lug-topsail" }, { sail: "main-lug-topsail" }],
  },
  sailLadder: ["plain sail", "lugs", "reefed lugs", "double-reefed lugs", "close-reefed lugs", "fore lug and mizzen", "bare poles"],
};
