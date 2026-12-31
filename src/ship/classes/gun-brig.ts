/**
 * The French gun-brig: the convoy's escort and commander in the first command
 * (docs/design/the-first-command.md, "The situation": "a naval gun-brig of 10 to 14 guns and about 80
 * men, the escort's commander, a slow sailer").
 *
 * Built on the one such vessel of the Breton coast whose figures were found: the gunboat no. 93, which
 * escorted grain vessels from Perros to Brest and was taken by HMS Scylla off Morlaix on 8 May 1811.
 * She was 24.7 m on the waterline, carried ten 4-pounders (a 24-pounder carronade and four swivels as
 * well, by the Gazette's account of the *Canonnier*) and 50 to 77 men, and was called "crank and
 * over-rigged" (docs/references/first-command-ships.md, 4.4; first-command-setting.md, the glossary).
 *
 * For 1796 she is armed with twelve French long 6-pounders: the regulation of 1786 gave the 8, 6 and 4
 * to small craft, French carronades were not a navy gun until 1804, and the level wants an escort whose
 * long guns tell at a range where the sloop's carronades do not ("The dilemma"). The ten 4-pounders of
 * no. 93 are the alternative (docs/review/first-command-overnight.md, the questions).
 *
 * ESTIMATES (marked where they stand): beam, draught and displacement, from her waterline and the
 * form of a small brig; her rig, the brig-sloop's canvas for her displacement on the sloop's masts. Hydrodynamic and rig coefficients are CALIBRATION values
 * (src/trials/calibrate.ts `gun-brig`, GUN_BRIG_TARGETS); change them only by calibrating again.
 */
import * as Maths from "../../core/maths.ts";
import { feet } from "../../core/units.ts";
import { armament } from "../guns.ts";
import type { SailSpec, ShipClass } from "../types.ts";
import { ALBATROSS } from "./albatross.ts";
import { steelTackle } from "../ground-tackle.ts";

/** Her length against the brig-sloop's: sail centres fore and aft and the rudder scale by it. */
const K = 24.7 / ALBATROSS.hull.lwl;
/** Her displacement against the brig-sloop's, to the two-thirds power: her canvas scales by it. */
const AREA = Maths.pow(240_000 / ALBATROSS.hull.displacement, 2 / 3);

/*
 * "Over-rigged" in the period's sense: masts too tall for her, too much weight aloft. So she carries the
 * brig-sloop's canvas for her displacement (no more drive for her size), on masts as tall as the sloop's:
 * the sails' centres at the sloop's heights, which heel her hard. Read as more canvas for her size, she
 * was a flyer in light airs, which the record of a slow sailer forbids.
 */
const sails: SailSpec[] = ALBATROSS.sails.map((s) => ({
  ...s,
  area: Math.round(s.area * AREA),
  ceX: Math.round(s.ceX * K * 10) / 10,
  ...(s.reefCeX ? { reefCeX: s.reefCeX.map((x) => Math.round(x * K * 100) / 100) } : {}),
}));

export const GUN_BRIG: ShipClass = {
  id: "gun-brig",
  name: "French gun-brig (12 guns)",
  // Her cabin, aft under her flush deck: an ESTIMATE from the deck plans (docs/references/chart-work.md).
  cabin: { seconds: 7, withinHail: true },
  notes: "A naval gun-brig of the Breton coast, after the gunboat no. 93 taken by HMS Scylla in 1811. Crank and over-rigged; a slow sailer.",
  sources: [
    "docs/references/first-command-ships.md (section 4.4: histoiremaritimebretagnenord.fr after Corbière 1833 and Girard and Lecomte 1837)",
    "docs/references/first-command-setting.md (the glossary: the Canonnier, Gazette 16484; the Scylla's action, James vol. 5, pp. 212–213)",
  ],
  historical: {
    lwlM: 24.7,
    armament: "no. 93: 10 × 4-pdrs; the Canonnier: 10 × long 4-pdrs, 1 × 24-pdr carronade, 4 swivels",
    complement: "50 to 77",
    character: "crank and over-rigged",
  },
  guns: 12,
  complement: 80,
  // Her sweeps (docs/design/sweeps.md; ESTIMATES): twelve, three men to each, 1¾ knots in a flat calm.
  sweeps: { count: 12, menEach: 3, outSeconds: 180, inSeconds: 90, calmKn: 1.75 },
  // Six a side along her waist, the sills 4 ft above the water (ESTIMATES).
  armament: armament([
    { deck: "upper", kind: "french-long-6", each: 6, fore: 8.5, aft: -8, sill: feet(4) },
  ]),
  // A long gun forward, shifted to a port in the bow bulwark for a chase (the user, 2026-12-11; the gunboats
  // carried a heavy gun firing ahead: docs/references/chase-guns.md). Her foremost larboard long 6.
  chasers: [{ gun: "upper-larboard-1", port: "bow" }],
  // Her ground tackle (anchoring.md, M2): ESTIMATE: about 180 tons for her 24.7 m waterline; Steel's brigs of 200 tons have three of 12 cwt.
  groundTackle: steelTackle(180),
  boats: [{ id: "boat", name: "boat", lengthFt: 18 }],
  hull: {
    lwl: 24.7, // no. 93's waterline
    beam: 7.6, // estimate: a gun vessel's breadth, a little under a third of her length
    draught: 2.8, // estimate, mean: she worked the coast inside the rocks
    displacement: 240_000, // estimate, kg: block 0.45
    gm: 1.092, // calibration: 16° of heel close-hauled in force 5, crank by the canvas she carries
    resistanceCoeff: 956.1, // calibration, held to FRICTION_PER_M2 on her wetted surface
    waveCoeff: 511.5, // calibration: a full-bodied gun vessel
    lateralCoeff: 48_110, // calibration
    inducedDrag: 2.001, // calibration
    crossflowCoeff: 300_000, // calibration, at its upper bound
    clrX: 1.2, // the brig-sloop's by length, set by her helm test (test/trials/gun-brig-calibration.test.ts)
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    yawGyration: 7.5, // the brig-sloop's by length
    foulFactor: 1.35,
    seawayCoeff: 854.6, // calibration
  },
  // The brig-sloop's rudder scaled to her length (force by area and lever as the cube, damping as the fourth power).
  rudder: { maxAngle: 35, rate: 4, coeff: 27_900, yawDamping: 789_000, yawDampingQuad: 37_600_000 },
  // Calibrated 2026-12-09 (score 0.91), every target met; the windage at its lower bound, as the brig-sloop's.
  rig: { ...ALBATROSS.rig, windageArea: 15, efficiency: 1.5 }, // efficiency the frigate's (not the Albatross's since 2026-12-18)
  // Six points, as the brig-sloop (T141 part 2, the user, 2026-12-21: the lugger is the weatherly one of the escort).
  fullAndBy: ALBATROSS.fullAndBy,
  sections: ALBATROSS.sections,
  sails,
  presets: ALBATROSS.presets,
  sailLadder: ALBATROSS.sailLadder,
  spillLadder: ALBATROSS.spillLadder,
  answers: ALBATROSS.answers,
  lanes: ALBATROSS.lanes,
};
