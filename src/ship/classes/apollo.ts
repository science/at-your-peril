/**
 * Apollo class: 36-gun, 18-pounder fifth-rate frigate. Sir William Rule's 1798 design; 27 ships
 * were built, making it the most numerous British frigate class of the period.
 *
 * Historical figures (HMS Apollo, 1799): gundeck 145 ft (44.2 m), keel 122 ft 4 in, beam 38 ft 4 in
 * (11.68 m), depth in hold 13 ft 3 in, 943–956 tons burthen, complement 264.
 *
 * ESTIMATES (not from a primary source; refine from Gardiner, Lavery, Steel's spar tables):
 * waterline length, draught, displacement, GM, sail areas and centres of effort, spar ratings.
 * Hydrodynamic and rig coefficients are CALIBRATION values tuned by the sea-trials harness
 * against the targets in docs/references/sailing-models.md; change them only via calibration.
 */
import { feet } from "../../core/units.ts";
import { armament } from "../guns.ts";
import { JOLLY_DRAG, LAUNCH_DRAG } from "./cutter.ts";
import type { SailSpec, ShipClass } from "../types.ts";
import { steelTackle } from "../ground-tackle.ts";

const TOPSAIL_REEFS = [1, 0.85, 0.7, 0.55] as const; // three reef bands, then close-reefed
const COURSE_REEFS = [1, 0.85] as const;
const NO_REEFS = [1] as const;

const sails: SailSpec[] = [
  // Foremast (≈13 m forward of midships)
  { id: "fore-course", name: "fore course", mast: "fore", section: "fore-lower", kind: "square", trim: "fore", area: 210, ceX: 13, ceZ: 12, reefFactors: COURSE_REEFS },
  { id: "fore-topsail", name: "fore topsail", mast: "fore", section: "fore-top", kind: "square", trim: "fore", area: 245, ceX: 13, ceZ: 23, reefFactors: TOPSAIL_REEFS },
  { id: "fore-topgallant", name: "fore topgallant", mast: "fore", section: "fore-topgallant", kind: "square", trim: "fore", area: 85, ceX: 13, ceZ: 32, reefFactors: NO_REEFS },
  { id: "fore-royal", name: "fore royal", mast: "fore", section: "fore-topgallant", kind: "square", trim: "fore", area: 35, ceX: 13, ceZ: 38, reefFactors: NO_REEFS },
  // Mainmast (≈1 m abaft midships)
  { id: "main-course", name: "main course", mast: "main", section: "main-lower", kind: "square", trim: "main", area: 275, ceX: -1, ceZ: 12.5, reefFactors: COURSE_REEFS },
  { id: "main-topsail", name: "main topsail", mast: "main", section: "main-top", kind: "square", trim: "main", area: 300, ceX: -1, ceZ: 24, reefFactors: TOPSAIL_REEFS },
  { id: "main-topgallant", name: "main topgallant", mast: "main", section: "main-topgallant", kind: "square", trim: "main", area: 105, ceX: -1, ceZ: 34, reefFactors: NO_REEFS },
  { id: "main-royal", name: "main royal", mast: "main", section: "main-topgallant", kind: "square", trim: "main", area: 45, ceX: -1, ceZ: 40, reefFactors: NO_REEFS },
  // Mizzen (≈13 m abaft midships)
  { id: "mizzen-topsail", name: "mizzen topsail", mast: "mizzen", section: "mizzen-top", kind: "square", trim: "mizzen", area: 125, ceX: -13, ceZ: 19, reefFactors: TOPSAIL_REEFS },
  { id: "mizzen-topgallant", name: "mizzen topgallant", mast: "mizzen", section: "mizzen-topgallant", kind: "square", trim: "mizzen", area: 45, ceX: -13, ceZ: 27, reefFactors: NO_REEFS },
  { id: "spanker", name: "spanker", mast: "mizzen", section: "mizzen-lower", kind: "fore-aft", trim: "spanker", area: 135, ceX: -18, ceZ: 10, reefFactors: [1, 0.75] },
  // Headsails and staysails
  { id: "jib", name: "jib", mast: "bowsprit", section: "jibboom", kind: "fore-aft", trim: "head", area: 115, ceX: 27, ceZ: 13, reefFactors: NO_REEFS },
  { id: "fore-topmast-staysail", name: "fore topmast staysail", mast: "bowsprit", section: "bowsprit", kind: "fore-aft", trim: "head", area: 70, ceX: 20, ceZ: 12, reefFactors: NO_REEFS },
  { id: "main-staysail", name: "main staysail", mast: "main", section: "main-lower", kind: "fore-aft", trim: "stay", area: 85, ceX: 6, ceZ: 13, reefFactors: NO_REEFS },
  { id: "main-topmast-staysail", name: "main topmast staysail", mast: "main", section: "main-top", kind: "fore-aft", trim: "stay", area: 80, ceX: 5, ceZ: 22, reefFactors: NO_REEFS },
  { id: "mizzen-staysail", name: "mizzen staysail", mast: "mizzen", section: "mizzen-lower", kind: "fore-aft", trim: "stay", area: 55, ceX: -7, ceZ: 12, reefFactors: NO_REEFS },
  // Studding sails, each entry the pair (larboard and starboard). Steel (1794) rigs every rate
  // with them: lower studding sails from the fore yard only (the main yard's would foul the
  // boats on the booms), topmast and topgallant studding sails on fore and main, none on the
  // mizzen. Listed after the plain sail so that the crew sets them last on each mast.
  // ESTIMATES: a topmast studding sail about 0.35 of its topsail, a lower one about 0.35 of the
  // fore course, a topgallant one about 0.3 of its topgallant, each side.
  { id: "fore-lower-studding", name: "fore lower studding sails", mast: "fore", section: "fore-lower", kind: "square", trim: "fore", area: 150, ceX: 13, ceZ: 10, reefFactors: NO_REEFS, studding: true },
  { id: "fore-topmast-studding", name: "fore topmast studding sails", mast: "fore", section: "fore-top", kind: "square", trim: "fore", area: 160, ceX: 13, ceZ: 23, reefFactors: NO_REEFS, studding: true },
  { id: "fore-topgallant-studding", name: "fore topgallant studding sails", mast: "fore", section: "fore-topgallant", kind: "square", trim: "fore", area: 50, ceX: 13, ceZ: 32, reefFactors: NO_REEFS, studding: true },
  { id: "main-topmast-studding", name: "main topmast studding sails", mast: "main", section: "main-top", kind: "square", trim: "main", area: 190, ceX: -1, ceZ: 24, reefFactors: NO_REEFS, studding: true },
  { id: "main-topgallant-studding", name: "main topgallant studding sails", mast: "main", section: "main-topgallant", kind: "square", trim: "main", area: 60, ceX: -1, ceZ: 34, reefFactors: NO_REEFS, studding: true },
];

const topsails = (reef: number) => [
  { sail: "fore-topsail", reef },
  { sail: "main-topsail", reef },
  { sail: "mizzen-topsail", reef },
];
const courses = (reef = 0) => [
  { sail: "fore-course", reef },
  { sail: "main-course", reef },
];
const topgallants = [{ sail: "fore-topgallant" }, { sail: "main-topgallant" }, { sail: "mizzen-topgallant" }];
const headsails = [{ sail: "jib" }, { sail: "fore-topmast-staysail" }];
const allPlainSail = [
  ...courses(), ...topsails(0), ...topgallants, { sail: "fore-royal" }, { sail: "main-royal" },
  ...headsails, { sail: "spanker" }, { sail: "main-staysail" }, { sail: "main-topmast-staysail" },
  { sail: "mizzen-staysail" },
];
const studdingSails = sails.filter((s) => s.studding).map((s) => ({ sail: s.id }));

export const APOLLO: ShipClass = {
  id: "apollo",
  name: "Apollo class (36-gun, 18-pounder frigate)",
  // Her cabin, under the quarterdeck, reached by the companion ladder: an ESTIMATE from the deck plans (docs/references/chart-work.md).
  cabin: { seconds: 18, withinHail: true },
  notes: "Sir William Rule, 1798; 27 ships. Fifth rate.",
  sources: [
    "https://en.wikipedia.org/wiki/Apollo-class_frigate",
    "https://en.wikipedia.org/wiki/HMS_Apollo_(1799)",
    "docs/references/sailing-models.md (calibration targets)",
  ],
  historical: {
    designer: "Sir William Rule",
    designed: 1798,
    shipsBuilt: 27,
    gundeckFt: 145,
    keel: "122 ft 4 in",
    beam: "38 ft 4 in",
    depthInHold: "13 ft 3 in",
    burthen: "943–956 bm",
    armament: "26 × 18-pdr (upper deck); 9-pdrs and 32-pdr carronades (quarterdeck, forecastle)",
  },
  guns: 36,
  complement: 264,
  // 26 long 18-pounders on the upper deck; on the quarterdeck 2 long 9-pounders and 10 32-pounder
  // carronades; on the forecastle 2 long 9-pounders and 4 carronades (docs/references/gunnery.md,
  // section 3.1). The upper-deck sills 7 ft 6 in above the water: Steel's 36 and 38 have 7 ft 8 in,
  // his rule for frigates six to seven feet (addendum, section 1). The ports' places, about 2.5 m
  // apart, and the quarterdeck and forecastle sills are ESTIMATES.
  armament: armament([
    { deck: "upper", kind: "long-18", each: 13, fore: 15.5, aft: -14.5, sill: feet(7.5) },
    { deck: "forecastle", kind: "long-9", each: 1, fore: 19, aft: 19, sill: 3.9 },
    { deck: "forecastle", kind: "carronade-32", each: 2, fore: 16.5, aft: 14.5, sill: 3.9 },
    { deck: "quarterdeck", kind: "carronade-32", each: 5, fore: -6, aft: -15, sill: 4.0 },
    { deck: "quarterdeck", kind: "long-9", each: 1, fore: -17.5, aft: -17.5, sill: 4.0 },
  ]),
  // Her long 9s are her chase guns: the forecastle's to the bow ports, the quarterdeck's to the stern (chase-guns.md, INFERENCE).
  chasers: [
    { gun: "forecastle-larboard-1", port: "bow" }, { gun: "forecastle-starboard-1", port: "bow" },
    { gun: "quarterdeck-larboard-6", port: "stern" }, { gun: "quarterdeck-starboard-6", port: "stern" },
  ],
  // ESTIMATE (docs/references/ships-boats.md, section 1): no Admiralty list of a 36's boats for
  // these years could be read. The kinds are those Steel rigs for a 36 with the usual additions;
  // the lengths are sizes from his 1805 table of boats. Only the first cutter is in use so far.
  // Her ground tackle (anchoring.md, M2): Steel at her 950 tons burthen.
  groundTackle: steelTackle(950),
  boats: [
    // The launch (anchoring.md, Decided here 23): sixteen oars and the boatswain, kept for laying out anchors. ESTIMATE.
    { id: "launch", name: "launch", lengthFt: 30, vessel: "cutter", crew: 17, prizeCrews: 2, prizeCrew: 5, officer: "the boatswain", drag: LAUNCH_DRAG, drawn: 30 / 25, heavy: true },
    { id: "barge", name: "barge", lengthFt: 28 },
    { id: "pinnace", name: "pinnace", lengthFt: 25 },
    { id: "first-cutter", name: "first cutter", lengthFt: 25, vessel: "cutter", crew: 10, prizeCrews: 2, prizeCrew: 5, officer: "Mr Lisle" },
    { id: "second-cutter", name: "second cutter", lengthFt: 21 },
    { id: "jolly-boat", name: "jolly boat", lengthFt: 16, vessel: "cutter", crew: 5, prizeCrews: 1, prizeCrew: 3, officer: "the master's mate", drag: JOLLY_DRAG, drawn: 16 / 25 },
  ],
  hull: {
    lwl: 41.5, // estimate (gundeck 44.2 m)
    beam: feet(38 + 4 / 12),
    draught: 4.9, // estimate, mean loaded
    displacement: 1_350_000, // estimate, kg
    gm: 1.017, // calibration (heel ~11° close-hauled, force 5)
    resistanceCoeff: 2673, // calibration (Froude's Greyhound scaled gives ~1700 at low speed)
    waveCoeff: 50.93,
    lateralCoeff: 100_600,
    inducedDrag: 2.012,
    crossflowCoeff: 132_300,
    clrX: 5, // centre of hull lift forward of midships: slight weather helm close-hauled in force 5
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    yawGyration: 12.5,
    foulFactor: 1.35,
    seawayCoeff: 267.6,
  },
  // Rudder ~4 m² about 20 m abaft the centre: moment ≈ ½ρ·A·(dCL/dδ)·lever ≈ 70 kN·m per (m/s)² per rad.
  rudder: { maxAngle: 35, rate: 4, coeff: 70_000, yawDamping: 6_300_000, yawDampingQuad: 300_000_000 },
  rig: {
    squareLimit: 34, // 3 points to the centreline
    foreAftLimit: 12,
    cnSquare: [[0, 0], [10, 0.3], [20, 0.6], [30, 0.85], [45, 1.05], [60, 1.15], [90, 1.3]],
    cnForeAft: [[0, 0], [5, 0.5], [10, 0.9], [15, 1.1], [20, 1.2], [35, 1.2], [90, 1.25]],
    windageArea: 103.5,
    windageHeight: 12,
    efficiency: 1.5,
    braceRate: 3,
    sheetRate: 6,
    // Fore-and-aft sails are sheeted to leeward, gybed only when the wind is well round the stern
    // (decisions.md, 2026-12-06: without it the sheets were hauled across on the quarter).
    leeSheets: true,
  },
  // Strengths set so that Beaufort's 1806 man-of-war canvas for forces 5–9 can just be carried
  // full and by at the top of each force (test/sailing/rig.test.ts). Lower masts and bowsprit
  // carry a 15% margin so that overpressing takes spars aloft first. "Rated wind" is a strength
  // scale (sail force at that apparent wind, see rig-loads.ts), not a literal wind limit.
  // `fromAhead`: ESTIMATES (laying-aback.md, L2). No source gives a figure. They are mild because a
  // sail aback already loads its mast two to three and a half times what it does drawing
  // close-hauled (it stands square to the wind), and every tack lays the yards aback for a while.
  sections: [
    { id: "fore-lower", mast: "fore", level: 0, ratedWindKn: 33.3, fromAhead: 0.95 },
    { id: "fore-top", mast: "fore", level: 1, ratedWindKn: 25.2, fromAhead: 0.9 },
    { id: "fore-topgallant", mast: "fore", level: 2, ratedWindKn: 21.4, fromAhead: 0.8 },
    { id: "main-lower", mast: "main", level: 0, ratedWindKn: 30.3, fromAhead: 0.95 },
    { id: "main-top", mast: "main", level: 1, ratedWindKn: 23.3, fromAhead: 0.9 },
    { id: "main-topgallant", mast: "main", level: 2, ratedWindKn: 21.4, fromAhead: 0.8 },
    { id: "mizzen-lower", mast: "mizzen", level: 0, ratedWindKn: 27.5, fromAhead: 0.95 },
    { id: "mizzen-top", mast: "mizzen", level: 1, ratedWindKn: 25.6, fromAhead: 0.9 },
    { id: "mizzen-topgallant", mast: "mizzen", level: 2, ratedWindKn: 24.7, fromAhead: 0.8 },
    { id: "bowsprit", mast: "bowsprit", level: 0, ratedWindKn: 43.2 },
    { id: "jibboom", mast: "bowsprit", level: 1, ratedWindKn: 33.4 },
  ],
  sails,
  presets: {
    "bare poles": [],
    "storm staysails": [{ sail: "main-staysail" }, { sail: "fore-topmast-staysail" }, { sail: "mizzen-staysail" }],
    "close-reefed topsails": [...topsails(3), { sail: "fore-topmast-staysail" }],
    "courses and close-reefed topsails": [...courses(1), ...topsails(3), { sail: "fore-topmast-staysail" }],
    "double-reefed topsails": [...courses(), ...topsails(2), ...headsails, { sail: "spanker", reef: 1 }],
    "double-reefed topsails and topgallants": [...courses(), ...topsails(2), ...topgallants, ...headsails, { sail: "spanker", reef: 1 }],
    "reefed topsails": [...courses(), ...topsails(1), ...headsails, { sail: "spanker" }],
    "reefed topsails and topgallants": [...courses(), ...topsails(1), ...topgallants, ...headsails, { sail: "spanker" }],
    topsails: [...topsails(0), ...headsails, { sail: "spanker" }],
    "plain sail": [...courses(), ...topsails(0), ...topgallants, ...headsails, { sail: "spanker" }],
    "all plain sail": allPlainSail,
    // "Make all sail": plain sail and studding sails alow and aloft, for a run or a chase.
    "all sail": [...allPlainSail, ...studdingSails],
  },
  // Beaufort's 1806 scale, read as the steps of shortening sail: studding sails in, then royals
  // and staysails; a reef in the topsails, then the topgallants handed; a second reef; close
  // reefs with the courses reefed, then the courses handed; storm staysails; bare poles.
  sailLadder: [
    "all sail", "all plain sail", "plain sail", "reefed topsails and topgallants", "reefed topsails",
    "double-reefed topsails", "courses and close-reefed topsails", "close-reefed topsails", "storm staysails", "bare poles",
  ],
};
