/**
 * Albatross class: 18-gun brig-sloop, Sir William Rule's design of 1795; eight built 1795–96 (Pelican,
 * Kite, Star, Sylph, Swallow, Dispatch, Albatross, Raven). The player's first command
 * (docs/design/the-first-command.md): a commander's sloop of 1796, armed as built with sixteen
 * 32-pounder carronades and two long 6-pounder bow chasers.
 *
 * Historical figures (threedecks after Winfield, the class and HMS Pelican): gundeck 96 ft 0 in
 * (Pelican 96 ft 2 in), keel 73 ft 9½ in, breadth 30 ft 6 in (Pelican 30 ft 7¾ in), depth in hold
 * 12 ft 9 in, 365 to 369 tons burthen; Pelican drew 5 ft 4 in forward and 11 ft 0 in aft as fitted;
 * complement 121. She is the Cruizer class's forerunner by the same designer: the same breadth,
 * depth, rig and guns, four feet shorter, so the Cruizer's figures in
 * docs/references/first-command-ships.md (section 1) are taken for her, scaled by 96/100 in length.
 *
 * ESTIMATES (marked where they stand): waterline, draught at sea, displacement, the spars by Steel's
 * brig rule, every sail's area and centre, the ports' places, the boats. Hydrodynamic and rig
 * coefficients are CALIBRATION values (src/trials/calibrate.ts `albatross`, ALBATROSS_TARGETS);
 * change them only by calibrating again.
 *
 * Her boom mainsail (Steel: "the main sail ... set in the plane of her keel, and ... extended by a gaff
 * at the head and a boom at the foot") plays the part a ship's spanker plays, and until the crew name
 * sails by their role (the-first-command.md, S6) it carries the spanker's id and trim group.
 */
import { feet } from "../../core/units.ts";
import { armament } from "../guns.ts";
import { JOLLY_DRAG, LAUNCH_DRAG, SECOND_CUTTER_DRAG } from "./cutter.ts";
import type { PresetEntry, SailSpec, ShipClass } from "../types.ts";
import { APOLLO } from "./apollo.ts";
import { steelTackle } from "../ground-tackle.ts";

const TOPSAIL_REEFS = [1, 0.85, 0.7, 0.55] as const; // three reef bands, then close-reefed (the Apollo's)
const COURSE_REEFS = [1, 0.85] as const;
const NO_REEFS = [1] as const;
/** Steel's brig's mainsail: three reef bands parallel to the foot, the upper nearly half way up (ESTIMATE as shares). */
const BOOM_REEFS = [1, 0.8, 0.62, 0.45, 0.267] as const;
/**
 * The last is the balance reef (Steel, 1794, "Brig's Main-sail"), 27% of the sail by his measures: the strip along the
 * gaff and the leech, its middle further aft (docs/design/what-she-can-lie.md).
 */
const BALANCE_REEF = BOOM_REEFS.length - 1;

/*
 * Sails (ESTIMATES, first-command-ships.md, 1.5): the Cruizer's areas by her scaled spars, times 0.95
 * for the Albatross's shorter hull and masts (Steel's rule gives her main mast 69.6 ft against the
 * Cruizer's 71.6). Centres fore and aft from Steel's mast positions (the fore mast three twentieths of
 * her length abaft the stem, the main two thirds), heights from the masts' lengths. Studding sails in
 * the Apollo's proportions to the sails they extend.
 */
const sails: SailSpec[] = [
  // Fore mast (≈10.3 m forward of midships)
  { id: "fore-course", name: "fore course", mast: "fore", section: "fore-lower", kind: "square", trim: "fore", area: 119, ceX: 10.3, ceZ: 8.7, reefFactors: COURSE_REEFS },
  { id: "fore-topsail", name: "fore topsail", mast: "fore", section: "fore-top", kind: "square", trim: "fore", area: 109, ceX: 10.3, ceZ: 17, reefFactors: TOPSAIL_REEFS },
  { id: "fore-topgallant", name: "fore topgallant", mast: "fore", section: "fore-topgallant", kind: "square", trim: "fore", area: 55, ceX: 10.3, ceZ: 24.3, reefFactors: NO_REEFS },
  { id: "fore-royal", name: "fore royal", mast: "fore", section: "fore-topgallant", kind: "square", trim: "fore", area: 19, ceX: 10.3, ceZ: 29.2, reefFactors: NO_REEFS },
  // Main mast (≈4.9 m abaft midships)
  { id: "main-course", name: "main course", mast: "main", section: "main-lower", kind: "square", trim: "main", area: 128, ceX: -4.9, ceZ: 10.7, reefFactors: COURSE_REEFS },
  { id: "main-topsail", name: "main topsail", mast: "main", section: "main-top", kind: "square", trim: "main", area: 109, ceX: -4.9, ceZ: 19, reefFactors: TOPSAIL_REEFS },
  { id: "main-topgallant", name: "main topgallant", mast: "main", section: "main-topgallant", kind: "square", trim: "main", area: 55, ceX: -4.9, ceZ: 26.2, reefFactors: NO_REEFS },
  { id: "main-royal", name: "main royal", mast: "main", section: "main-topgallant", kind: "square", trim: "main", area: 19, ceX: -4.9, ceZ: 31.1, reefFactors: NO_REEFS },
  // The boom mainsail, its centre about 6.5 m abaft the main mast
  { id: "spanker", name: "boom mainsail", mast: "main", section: "main-lower", kind: "fore-aft", trim: "spanker", area: 190, ceX: -11.5, ceZ: 10.2, reefFactors: BOOM_REEFS, reefCeX: [0, 0, 0, 0, -0.93] },
  // Head sails and staysails
  { id: "jib", name: "jib", mast: "bowsprit", section: "jibboom", kind: "fore-aft", trim: "head", area: 50, ceX: 17.5, ceZ: 10.5, reefFactors: NO_REEFS },
  // "Probably a flying jib on the jib boom" (first-command-ships.md, 1.5, an estimate). A brig needs
  // it more than a ship: close-hauled her square sails draw little and her boom mainsail much, and
  // without a large spread of head sail she flies up into the wind faster than her rudder can bear
  // her away (test/trials/albatross-calibration.test.ts).
  { id: "flying-jib", name: "flying jib", mast: "bowsprit", section: "jibboom", kind: "fore-aft", trim: "head", area: 35, ceX: 20.5, ceZ: 13, reefFactors: NO_REEFS },
  { id: "fore-topmast-staysail", name: "fore topmast staysail", mast: "bowsprit", section: "bowsprit", kind: "fore-aft", trim: "head", area: 35, ceX: 14, ceZ: 9.5, reefFactors: NO_REEFS },
  { id: "main-staysail", name: "main staysail", mast: "main", section: "main-lower", kind: "fore-aft", trim: "stay", area: 38, ceX: 2.9, ceZ: 9, reefFactors: NO_REEFS },
  { id: "main-topmast-staysail", name: "main topmast staysail", mast: "main", section: "main-top", kind: "fore-aft", trim: "stay", area: 33, ceX: 2.5, ceZ: 16, reefFactors: NO_REEFS },
  // Studding sails, each entry the pair
  { id: "fore-lower-studding", name: "fore lower studding sails", mast: "fore", section: "fore-lower", kind: "square", trim: "fore", area: 85, ceX: 10.3, ceZ: 7.5, reefFactors: NO_REEFS, studding: true },
  { id: "fore-topmast-studding", name: "fore topmast studding sails", mast: "fore", section: "fore-top", kind: "square", trim: "fore", area: 71, ceX: 10.3, ceZ: 17, reefFactors: NO_REEFS, studding: true },
  { id: "fore-topgallant-studding", name: "fore topgallant studding sails", mast: "fore", section: "fore-topgallant", kind: "square", trim: "fore", area: 32, ceX: 10.3, ceZ: 24.3, reefFactors: NO_REEFS, studding: true },
  { id: "main-topmast-studding", name: "main topmast studding sails", mast: "main", section: "main-top", kind: "square", trim: "main", area: 69, ceX: -4.9, ceZ: 19, reefFactors: NO_REEFS, studding: true },
  { id: "main-topgallant-studding", name: "main topgallant studding sails", mast: "main", section: "main-topgallant", kind: "square", trim: "main", area: 31, ceX: -4.9, ceZ: 26.2, reefFactors: NO_REEFS, studding: true },
];

const ids = new Set(sails.map((s) => s.id));
/**
 * Her sail plans are the Apollo's without the mizzen, so the crew's orders name the same plans: a
 * brig shortens sail in the same steps (Beaufort's scale), less the mizzen topsail, topgallant and
 * staysail she does not have. One difference: the boom mainsail is reefed with the topsails, band for
 * band. It is near two fifths of her canvas under topsails, where a frigate's spanker is a tenth, and
 * left full it gives her more weather helm than her rudder can hold; it is reefed once more where no
 * courses are set, since her fore course is the sail that balances it forward. The other: the flying jib is set with
 * the jib until the topsails are double-reefed.
 * Under close-reefed topsails, with the courses or without, the Apollo sets nothing on her mizzen; a brig so has nothing
 * abaft her main mast and falls off with the wheel hard over, so she sets the boom mainsail balance-reefed (T136).
 */
function brigPlan(entries: readonly PresetEntry[]): PresetEntry[] {
  const topsailReef = entries.find((e) => e.sail === "main-topsail")?.reef ?? 0;
  const courses = entries.some((e) => e.sail === "fore-course");
  return entries.filter((e) => ids.has(e.sail)).flatMap((e) =>
    e.sail === "spanker" ? [{ sail: e.sail, reef: Math.min(BALANCE_REEF - 1, Math.max(e.reef ?? 0, topsailReef, courses ? 0 : 1)) }]
    : e.sail === "jib" && topsailReef < 2 ? [e, { sail: "flying-jib" }]
    : [e]).concat(topsailReef === TOPSAIL_REEFS.length - 1 ? [{ sail: "spanker", reef: BALANCE_REEF }] : []);
}
const presets: Record<string, readonly PresetEntry[]> = Object.fromEntries(
  Object.entries(APOLLO.presets).map(([name, entries]) => [name, brigPlan(entries)]),
);

export const ALBATROSS: ShipClass = {
  id: "albatross",
  name: "Albatross class (18-gun brig-sloop)",
  // Her cabin, aft under her flush deck, a few steps from the wheel: an ESTIMATE from the deck plans (docs/references/chart-work.md).
  cabin: { seconds: 9, withinHail: true },
  notes: "Sir William Rule, 1795; eight brigs built 1795–96, three of them of fir. A commander's sloop.",
  sources: [
    "https://threedecks.org/index.php?display_type=show_class&id=91",
    "https://threedecks.org/index.php?display_type=show_ship&id=5730 (HMS Pelican, 1795)",
    "https://en.wikipedia.org/wiki/Albatross-class_brig-sloop",
    "docs/references/first-command-ships.md (section 1, the Cruizer class, her successor)",
  ],
  historical: {
    designer: "Sir William Rule",
    designed: 1795,
    shipsBuilt: 8,
    gundeckFt: 96,
    keel: "73 ft 9½ in",
    beam: "30 ft 6 in",
    depthInHold: "12 ft 9 in",
    burthen: "365–369 bm",
    armament: "16 × 32-pdr carronades; 2 × 6-pdr bow chasers",
  },
  guns: 18,
  complement: 121,
  // Her sweeps (docs/design/sweeps.md; ESTIMATES, docs/references/sweeps.md): sweep ports between her gunports on the plan,
  // eight a side; three men to a sweep; 2 knots in a flat calm (Smyth: brigs of 386 tons "swept at 3 knots or more").
  sweeps: { count: 16, menEach: 3, outSeconds: 240, inSeconds: 120, calmKn: 2 },
  // Sixteen 32-pounder carronades on her one flush deck and two long 6-pounders forward (threedecks,
  // after Winfield). The ports' places are the Cruizer plan's (ten a side, about 9 ft apart, from 6 ft
  // abaft the stem to 12 ft from the stern) scaled to 96 ft; the long sixes in the foremost ports, as
  // chasers; the sills 4½ ft above the water, Steel's rule for sloops (ESTIMATES).
  armament: armament([
    { deck: "upper", kind: "long-6", each: 1, fore: 12.9, aft: 12.9, sill: feet(4.5) },
    { deck: "upper", kind: "carronade-32", each: 8, fore: 10.4, aft: -11.1, sill: feet(4.5) },
  ]),
  // Her long 6s are her bow chasers, shifted from the foremost ports for a chase (first-command-ships.md, 6.1).
  chasers: [{ gun: "upper-larboard-1", port: "bow" }, { gun: "upper-starboard-1", port: "bow" }],
  // ESTIMATE (first-command-ships.md, 1.6): a launch on the booms, two cutters at the quarter davits,
  // a jolly boat. The first cutter sails as the 25 ft cutter class until a smaller boat is built. The jolly
  // boat hangs at a stern davit (T35): the sloop *Atalante*'s jolly boat did in 1807 (ships-boats.md, 1).
  // Her ground tackle (anchoring.md, M2): Steel between his 300- and 400-ton columns: three of 24 cwt, a stream of 7½, a kedge of 3½ (anchors.md, 1).
  groundTackle: steelTackle(367),
  boats: [
    // The launch (anchoring.md, Decided here 23): ten oars and the boatswain, kept for laying out anchors. ESTIMATE.
    { id: "launch", name: "launch", lengthFt: 22, vessel: "cutter", crew: 11, prizeCrews: 2, prizeCrew: 5, officer: "the boatswain", drag: LAUNCH_DRAG, drawn: 22 / 25, heavy: true },
    { id: "first-cutter", name: "first cutter", lengthFt: 21, vessel: "cutter", crew: 10, prizeCrews: 2, prizeCrew: 5, officer: "Mr Lisle", stowage: "quarter-davits" },
    // The second cutter (all-her-boats.md): six oars (May's schedule), a coxswain and a midshipman; no prize crew is told off for her, and other work than the soldiers finds her only when she is named. Her drag by her length. ESTIMATES.
    { id: "second-cutter", name: "second cutter", lengthFt: 18, vessel: "cutter", crew: 8, prizeCrews: 0, officer: "a midshipman", drag: SECOND_CUTTER_DRAG, drawn: 18 / 25, stowage: "quarter-davits" },
    // The jolly boat (the-convoy-orders.md, 5): a coxswain and four oars, one prize crew of three. She sails as
    // the cutter with a drag that slows her on every point and is drawn at her length, 16 ft of the cutter's 25.
    { id: "jolly-boat", name: "jolly boat", lengthFt: 16, vessel: "cutter", crew: 5, prizeCrews: 1, prizeCrew: 3, officer: "the master's mate", drag: JOLLY_DRAG, drawn: 16 / 25, stowage: "stern-davit" },
  ],
  hull: {
    lwl: 26.4, // estimate: the Cruizer's 90 ft waterline for her 100 ft gundeck, scaled to 96
    beam: feet(30.5),
    draught: 3.3, // estimate, mean at sea (stored, she floated deeper than Pelican's 5 ft 4 in and 11 ft as fitted)
    displacement: 400_000, // estimate, kg: by her form (block 0.45 to 0.5) and by the French brigs' ratio to burthen
    // Calibrated again 2026-12-18 toward the Cruizer's trial (CRUIZER_SPEED and CRUIZER_OFF_WIND in
    // src/trials/targets.ts; score 2.77, every target met): 5.99 knots close-hauled in force 5 where she made 5.27, 8.6
    // on the beam where 7.95. Her resistance, grip, seaway, crossflow and stability held at the 2026-12-09 fit that
    // mission 2 was tuned on: the speed is her drive (the rig's efficiency, at its bound) with less wave and induced
    // drag (at or near theirs). Fits with the hull free moved the grip by a quarter and the seaway by half
    // (docs/review/albatross-recalibration.md).
    gm: 1.151, // calibration 2026-12-09 (heel about 13° close-hauled in force 5: tender; 15.5 since the drive grew)
    resistanceCoeff: 1266, // calibration 2026-12-09, held to FRICTION_PER_M2 on her wetted surface
    waveCoeff: 1, // at its floor
    lateralCoeff: 71_920,
    inducedDrag: 1.17,
    crossflowCoeff: 235_500,
    // Her keel is deeply raked (Pelican drew 11 ft aft, 5 ft 4 in forward), so her lateral plane lies
    // aft and its centre nearer midships than in the frigates. Set so that she carries about
    // A little weather helm close-hauled in force 5, more under topsails (test/trials/albatross-calibration.test.ts holds it).
    clrX: 1.3,
    addedMassSurge: 0.06,
    addedMassSway: 0.8,
    yawGyration: 8, // the Apollo's by length
    foulFactor: 1.35,
    seawayCoeff: 684.1,
  },
  // Rudder about 3 m² (as deep as her sternpost, which the raked keel makes deep: about 3.4 m by 0.9)
  // some 13 m abaft her centre: by the Apollo's figure (4 m² at 20 m, 70,000) about 34,000. The yaw
  // damping is the Apollo's by the fourth power of the length.
  rudder: { maxAngle: 35, rate: 4, coeff: 34_000, yawDamping: 1_030_000, yawDampingQuad: 49_100_000 },
  // Windage: calibration 2026-12-09 (score 1.40), at its lower bound. Efficiency: calibration 2026-12-18 toward the
  // Cruizer (the frigate's 1.5 before): a brig's canvas, cut flatter and sheeted harder than a ship's, drew better.
  rig: { ...APOLLO.rig, windageArea: 15, efficiency: 1.8 }, // efficiency at its bound, the cutter's and the luggers' figure
  // Six points (first-command-ships.md, 1.5; T141 part 2, the user's choice 2026-12-20). Her polar's best ground to
  // windward is at 56°, where her boom mainsail and head sails, two fifths of her plain sail, still drive her and her
  // square sails barely draw; the model's square sail draws at a smaller angle to the wind than canvas did. No fit
  // of her hull or rig moved that best angle without costing her speed on every point of sail (fore-and-aft lift at
  // half, grip down a quarter, the yards braced 6° less sharp: 56° to 62° at most; docs/review/albatross-recalibration.md).
  // A brig was sailed by her square sails, so she is held to six points, and her speeds stay fit 3's.
  fullAndBy: 67.5,
  // The Apollo's strengths for her fore and main masts, bowsprit and jib-boom: each spar's rating is a
  // wind at which its own sails load it, so smaller spars carry smaller sails to the same winds.
  sections: APOLLO.sections.filter((s) => s.mast !== "mizzen"),
  sails,
  presets,
  sailLadder: APOLLO.sailLadder,
  // With no mizzen she keeps station with the main topsail shivered, then aback, as a frigate does with her mizzen
  // topsail; then the fore topsail, then the staysails and the headsails. The boom mainsail is not spilled: alone of
  // her canvas aft, spilling it gives her lee helm she cannot carry (S6 step 3, measured).
  // A third of the frigate's mass, she answers a change of sail sooner: 90 s by the cube root of her displacement's
  // share of the Apollo's (ESTIMATE; S6 step 4).
  answers: 60,
  // The boom mainsail is loosed and furled from the deck and the boom by the afterguard, not by the main topmen.
  lanes: { spanker: "boom" },
  spillLadder: [
    { group: "stay", mode: "luff" }, { group: "main", mode: "luff" }, { group: "spanker", mode: "luff" }, { group: "fore", mode: "luff" },
    { group: "head", mode: "luff" },
  ],
};
