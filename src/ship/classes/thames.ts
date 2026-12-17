/**
 * Thames class: 32-gun, 12-pounder fifth-rate frigate, a revival of Bately's Richmond class of
 * 1757. Seven ships launched 1804 to 1806 (Circe, Pallas, Jason, Thames, Hebe, Minerva,
 * Alexandria). The sham fight's opponent (docs/design/gunnery.md, D7).
 *
 * Historical figures: gundeck 127 ft, beam 34 ft, 658 tons burthen, complement 215. Secondary
 * sources give the class 9½ to 12 knots, half a knot to a knot slower than the Richmonds, fairly
 * weatherly, and worse than they in heavy weather (Wikipedia's article on the class, after
 * Winfield). No sea-trial figures were found (docs/references/gunnery.md, addendum D7).
 *
 * ESTIMATES: her hull and rig are the Apollo's scaled to her dimensions (the plan's fallback):
 * lengths along her by 127/145, heights aloft by 0.9, sail areas by the displacement ratio to the
 * two-thirds power (about 0.78; the plan's Steel's spar tables for a 32 could not be read), the
 * displacement by the ratio of the tons burthen. Hydrodynamic and rig coefficients are
 * CALIBRATION values fitted by src/trials/calibrate.ts (`thames`) to the Apollo's targets scaled
 * by Froude's law (THAMES_TARGETS in src/trials/targets.ts); change them only via calibration.
 */
import { feet } from "../../core/units.ts";
import { armament } from "../guns.ts";
import type { SailSpec, ShipClass } from "../types.ts";
import { APOLLO } from "./apollo.ts";
import { steelTackle } from "../ground-tackle.ts";

/** Lengths fore and aft: her gundeck against the Apollo's. */
const ALONG = 127 / 145;
/** Heights aloft: her masts are a little shorter (ESTIMATE). */
const ALOFT = 0.9;
/** Sail area: (658 / 950)^(2/3), the displacement ratio to the two-thirds power (ESTIMATE). */
const CANVAS = 0.78;

const sails: SailSpec[] = APOLLO.sails.map((s) => ({
  ...s,
  area: Math.round(s.area * CANVAS),
  ceX: Math.round(s.ceX * ALONG * 10) / 10,
  ceZ: Math.round(s.ceZ * ALOFT * 10) / 10,
}));

export const THAMES: ShipClass = {
  id: "thames",
  name: "Thames class (32-gun, 12-pounder frigate)",
  // Her cabin, under the quarterdeck, reached by the companion ladder: an ESTIMATE from the deck plans (docs/references/chart-work.md).
  cabin: { seconds: 15, withinHail: true },
  notes: "A revival of Bately's Richmond class of 1757; seven ships, 1804 to 1806. Fifth rate.",
  sources: [
    "https://en.wikipedia.org/wiki/Thames-class_frigate",
    "https://en.wikipedia.org/wiki/HMS_Circe_(1804)",
    "docs/references/gunnery.md (addendum D7, the Thames class)",
  ],
  historical: {
    designer: "Thomas Bately (Richmond class, revived)",
    designed: 1804,
    shipsBuilt: 7,
    gundeckFt: 127,
    beam: "34 ft",
    burthen: "658 bm",
    armament: "26 × 12-pdr (upper deck); 24-pdr carronades (quarterdeck, forecastle)",
  },
  guns: 32,
  complement: 215,
  // 26 long 12-pounders on the upper deck with their sills at 7 ft; 8 24-pounder carronades on
  // the quarterdeck and 4 on the forecastle (gunnery.md, "The opponent", inference from Winfield).
  // The ports' places are the Apollo's scaled to her length, and the upper sills (ESTIMATES).
  armament: armament([
    { deck: "upper", kind: "long-12", each: 13, fore: 13.5, aft: -12.7, sill: feet(7) },
    { deck: "forecastle", kind: "carronade-24", each: 2, fore: 15.5, aft: 13.5, sill: 3.6 },
    { deck: "quarterdeck", kind: "carronade-24", each: 4, fore: -5, aft: -13.5, sill: 3.7 },
  ]),
  // Carronades above, so her chase guns are long 12s from the ends of the main battery (chase-guns.md, INFERENCE).
  chasers: [
    // Her main deck's bridle ports, under the forecastle (docs/references/chase-guns.md).
    { gun: "upper-larboard-1", port: "bow", under: true }, { gun: "upper-starboard-1", port: "bow", under: true },
    { gun: "upper-larboard-13", port: "stern" }, { gun: "upper-starboard-13", port: "stern" },
  ],
  // ESTIMATE: the Apollo's boats, a size smaller. None is in use.
  // Her ground tackle (anchoring.md, M2): Steel at her 658 tons burthen.
  groundTackle: steelTackle(658),
  boats: [
    { id: "launch", name: "launch", lengthFt: 26 },
    { id: "pinnace", name: "pinnace", lengthFt: 24 },
    { id: "first-cutter", name: "first cutter", lengthFt: 24 },
    { id: "second-cutter", name: "second cutter", lengthFt: 20 },
    { id: "jolly-boat", name: "jolly boat", lengthFt: 16 },
  ],
  hull: {
    lwl: 36.4, // estimate: the Apollo's 41.5 m by 127/145
    beam: feet(34),
    draught: 4.4, // estimate, mean loaded
    displacement: 935_000, // estimate, kg: the Apollo's by 658/950
    gm: 1.07, // calibration
    resistanceCoeff: 2111, // calibration
    waveCoeff: 64.14,
    lateralCoeff: 99_730,
    inducedDrag: 1.659,
    crossflowCoeff: 99_590,
    clrX: 4.4,
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    yawGyration: 11,
    foulFactor: 1.35,
    seawayCoeff: 467.9,
  },
  // The Apollo's rudder and yaw damping scaled: area by length × draught, lever by length.
  rudder: { maxAngle: 35, rate: 4, coeff: 48_000, yawDamping: 3_700_000, yawDampingQuad: 177_000_000 },
  // Fitted 2026-12-07 (score 1.34, every target met). The windage area sits at its lower bound,
  // 50 m², and the efficiency at its upper, 1.5, as the Apollo's does.
  rig: { ...APOLLO.rig, windageArea: 50 },
  // The Apollo's strengths: each spar's rating is a wind at which its own sails load it, so the
  // smaller spars of a smaller ship carry her smaller sails to the same winds.
  sections: APOLLO.sections,
  sails,
  presets: APOLLO.presets,
  sailLadder: APOLLO.sailLadder,
};
