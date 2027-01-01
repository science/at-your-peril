/**
 * The French brig-corvette: the Hermine of mission 3 (docs/design/mission-3-plan.md; she is invented), one of the Belliqueuse class, Pierre
 * Forfait's design of 1793: two masts, one flush deck, built in 1793 and 1794 at Dieppe and Honfleur. All five were taken by the British,
 * who measured them. They were about the Pelican's tonnage, on a hull eight feet longer and two and a half feet narrower.
 *
 * SOURCED, secondhand (docs/references/french-brig-corvettes.md, after Winfield 2008 and Winfield and Roberts 2015): Mutine 104 ft 6 in by 28 ft,
 * 13 ft deep in the hold, 349 tons; Belliqueuse 104 ft 4½ in by 27 ft 7 in, 346 tons; Jalouse 102 ft 10 in, 12 ft 11½ in deep, 348 tons, 153 men
 * when she was taken, pierced for twenty guns and carrying sixteen; complements of 116 to 140. Their guns differed from ship to ship: sixes,
 * twelves, twenty-fours. The Hermine's sixteen long French 8-pounders are the plan's, and a privateer that had been the Belliqueuse carried 8s.
 *
 * ESTIMATES (marked where they stand): waterline, draught, displacement, the ports' places, her canvas.
 * No account of how the class sailed was found. So her hydrodynamic figures are not fitted to a speed somebody wished for: they are the
 * brig-sloop's by her own dimensions, with the same canvas and the same stability (she would be ballasted to stand up to it). What she gains or loses by being long and narrow is then the model's, to be measured.
 */
import { feet } from "../../core/units.ts";
import * as Maths from "../../core/maths.ts";
import { scaledSeawayCoeff } from "../../sea/effects.ts";
import { armament } from "../guns.ts";
import { steelTackle } from "../ground-tackle.ts";
import { wettedSurface } from "../hull.ts";
import type { SailSpec, ShipClass } from "../types.ts";
import { ALBATROSS } from "./albatross.ts";

const OURS = ALBATROSS.hull;
const SIZE = {
  lwl: 28.7, // estimate: the brig-sloop's waterline by her gundeck, 26.4 m for 96 ft, for the Mutine's 104 ft 6 in
  beam: feet(28), // the Mutine's
  draught: 3.4, // estimate, mean at sea: the brig-sloop's by the depth of her hold, 13 ft for 12 ft 9 in. A French brig of 1800 drew 3.5 (first-command-ships.md, 2.2)
  displacement: 400_000, // estimate, kg: the brig-sloop's, their tonnage being within a twentieth. Winfield and Roberts give 475 tons, no doubt with six months' stores
};
/** Lengths along her, and her side under water, against the brig-sloop's; and her grip, which for so shallow a fin goes by the square of its depth. */
const ALONG = SIZE.lwl / OURS.lwl, SIDE = (SIZE.lwl * SIZE.draught) / (OURS.lwl * OURS.draught), DEEP = (SIZE.draught / OURS.draught) ** 2;
const resistanceCoeff = (OURS.resistanceCoeff * wettedSurface(SIZE)) / wettedSurface(OURS);
const to = (places: number, x: number) => Math.round(x * Maths.pow(10, places)) / Maths.pow(10, places);

// The brig-sloop's canvas for the same weight of ship, at the same heights. Steel's rule for her length would give her 7% more, and the French,
// who went by the breadth, less: what she carried is not known.
const sails: SailSpec[] = ALBATROSS.sails.map((s) => ({
  ...s,
  ceX: to(1, s.ceX * ALONG),
  ...(s.reefCeX ? { reefCeX: s.reefCeX.map((x) => to(2, x * ALONG)) } : {}),
}));

export const BRIG_CORVETTE: ShipClass = {
  id: "brig-corvette",
  name: "French brig-corvette (Belliqueuse class, 16 guns)",
  // Her cabin, aft under her flush deck, as the brig-sloop's (ESTIMATE).
  cabin: { seconds: 9, withinHail: true },
  notes: "Pierre Forfait, 1793; five built at Dieppe and Honfleur, all taken by the British between 1795 and 1798.",
  sources: [
    "docs/references/french-brig-corvettes.md",
    "https://en.wikipedia.org/wiki/HMS_Mutine_(1797)",
    "https://en.wikipedia.org/wiki/French_brig_Belliqueuse_(1793)",
    "https://en.wikipedia.org/wiki/French_corvette_Jalouse_(1794)",
  ],
  historical: {
    designer: "Pierre-Alexandre-Laurent Forfait",
    designed: 1793,
    shipsBuilt: 5,
    gundeckFt: 104.5,
    keel: "84 ft 10 in",
    beam: "28 ft",
    depthInHold: "13 ft",
    burthen: "346–349 bm",
    armament: "twelve to sixteen guns, 6- to 24-pounders, by the ship and the year",
    complement: "116–140; the Jalouse 153 when taken",
  },
  guns: 16,
  complement: 130,
  // Sweeps as the brig-sloop's (ESTIMATE).
  sweeps: ALBATROSS.sweeps!,
  // Eight a side on her one deck, spread over a hull pierced for ten; the sills 4½ ft above the water, as the brig-sloop's (ESTIMATES).
  armament: armament([{ deck: "upper", kind: "french-long-8", each: 8, fore: 10.6, aft: -11.1, sill: feet(4.5) }]),
  // The Jalouse fired two stern-chasers for an hour and a half before she was taken, and had shifted guns to her vacant ports.
  chasers: [
    { gun: "upper-larboard-1", port: "bow" }, { gun: "upper-starboard-1", port: "bow" },
    { gun: "upper-larboard-8", port: "stern" }, { gun: "upper-starboard-8", port: "stern" },
  ],
  groundTackle: steelTackle(349),
  boats: [{ id: "launch", name: "launch", lengthFt: 22 }, { id: "boat", name: "boat", lengthFt: 18 }], // ESTIMATE
  hull: {
    ...SIZE,
    gm: OURS.gm,
    resistanceCoeff: Math.round(resistanceCoeff), // the brig-sloop's friction on her own wetted surface
    waveCoeff: OURS.waveCoeff,
    lateralCoeff: Math.round(OURS.lateralCoeff * DEEP),
    inducedDrag: to(2, (OURS.inducedDrag * (SIZE.lwl / SIZE.draught)) / (OURS.lwl / OURS.draught)), // a longer keel for its depth is the poorer foil
    crossflowCoeff: Math.round(OURS.crossflowCoeff * SIDE),
    clrX: to(1, OURS.clrX * ALONG),
    addedMassSurge: OURS.addedMassSurge,
    addedMassSway: OURS.addedMassSway,
    yawGyration: to(1, OURS.yawGyration * ALONG),
    foulFactor: OURS.foulFactor,
    seawayCoeff: to(1, scaledSeawayCoeff({ ...SIZE, resistanceCoeff }, OURS)),
  },
  // The brig-sloop's rudder by her length: force by area and lever as the cube, damping as the fourth power.
  rudder: {
    maxAngle: ALBATROSS.rudder.maxAngle, rate: ALBATROSS.rudder.rate, coeff: Math.round(ALBATROSS.rudder.coeff * Maths.pow(ALONG, 3)),
    yawDamping: Math.round(ALBATROSS.rudder.yawDamping * Maths.pow(ALONG, 4)), yawDampingQuad: Math.round(ALBATROSS.rudder.yawDampingQuad * Maths.pow(ALONG, 4)),
  },
  rig: { ...ALBATROSS.rig, windageArea: to(1, ALBATROSS.rig.windageArea * ALONG) },
  fullAndBy: ALBATROSS.fullAndBy,
  sections: ALBATROSS.sections,
  sails,
  presets: ALBATROSS.presets,
  sailLadder: ALBATROSS.sailLadder,
  spillLadder: ALBATROSS.spillLadder!,
  answers: ALBATROSS.answers!,
  lanes: ALBATROSS.lanes!,
};
