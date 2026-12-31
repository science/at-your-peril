/** Ship class (design data) and ship instance (state) types. SI units throughout. */
import type { GunSpec } from "./guns.ts";
import type { GroundTackle } from "./ground-tackle.ts";

export type MastId = "bowsprit" | "fore" | "main" | "mizzen";
/** Sails trimmed together: square sails per mast share yards; fore-and-aft sails by group. */
export type TrimGroupId = "fore" | "main" | "mizzen" | "head" | "stay" | "spanker";
export type SailKind = "square" | "fore-aft";
export const TRIM_GROUPS: readonly TrimGroupId[] = ["fore", "main", "mizzen", "head", "stay", "spanker"];

/** A spar section that can carry away: lower mast, topmast, topgallant mast, bowsprit, jib-boom. */
export interface SparSection {
  id: string;
  mast: MastId;
  /** 0 = lowest; losing a section loses every higher section on the same mast. */
  level: number;
  /** Apparent wind (kn) at which full sail on this section and above reaches its strength. */
  ratedWindKn: number;
  /**
   * The share of that strength it has against a load from ahead, a square sail aback: from astern
   * and abeam a mast is held by its shrouds and backstays, from ahead only by its stays
   * (docs/design/laying-aback.md, L2). Left out: as strong from ahead (a bowsprit, a boat's mast).
   */
  fromAhead?: number;
}

export interface SailSpec {
  id: string;
  name: string;
  mast: MastId;
  section: string;
  kind: SailKind;
  trim: TrimGroupId;
  /** Area in m² (unreefed). */
  area: number;
  /** Centre of effort: metres forward of midships, metres above the waterline. */
  ceX: number;
  ceZ: number;
  /** Area multiplier by number of reefs taken in; index 0 = no reefs (1.0). */
  reefFactors: readonly number[];
  /**
   * The last reef is a balance reef (T136; Steel, 1794: a band "from the nock ... to the uppermost reef-cringle on the
   * after-leech"), which leaves a narrow strip along the gaff and the leech: how far each reef moves her centre along the
   * ship (m, forward positive). Left out where the reefs are all bands.
   */
  reefCeX?: readonly number[];
  /**
   * A studding sail: one entry stands for the pair, set outboard of the yard on either side. It
   * shares its mast's yards and trim, draws only with the wind abaft the beam, and adds load to
   * its section without adding to the section's rated strength.
   */
  studding?: boolean;
  /**
   * A boat's lug sail: lowered, stowed, reefed and hoisted by hands sitting in the boat. Nothing
   * is done aloft, so every step of working it is a deck step (crew/sail-handling.ts).
   */
  lug?: boolean;
}

export interface HullSpec {
  lwl: number;
  beam: number;
  draught: number;
  displacement: number; // kg
  gm: number; // metacentric height, m
  /** Frictional/form resistance R = c·u² (N per (m/s)²) at low Froude number, clean copper. */
  resistanceCoeff: number;
  /** Wave-making: R multiplied by 1 + waveCoeff·max(0, Fn − 0.25)². */
  waveCoeff: number;
  /** Hull side force per (m/s)² per radian of leeway. */
  lateralCoeff: number;
  /** Induced drag: the hull's lateral force tilts back by the leeway angle (multiplier). */
  inducedDrag: number;
  /** Cross-flow drag for pure sideways motion, N per (m/s)². */
  crossflowCoeff: number;
  /** Centre of lateral resistance, metres forward of midships. */
  clrX: number;
  /** Added mass as fractions of displacement. */
  addedMassSurge: number;
  addedMassSway: number;
  /** Yaw radius of gyration (m), including added inertia. */
  yawGyration: number;
  /** Resistance multiplier for an uncoppered, foul bottom (fully foul = this). */
  foulFactor: number;
  /** Added resistance in a seaway: factor 1 + seawayCoeff·headSea·(H/lwl)². Includes pitching and slamming losses. */
  seawayCoeff: number;
}

export interface RudderSpec {
  maxAngle: number; // deg
  rate: number; // deg/s the helm can be put over
  /** Yaw moment per (m/s)² per radian of rudder. */
  coeff: number;
  /** Linear yaw damping (N·m per (rad/s) per (m/s)) and quadratic yaw damping. */
  yawDamping: number;
  yawDampingQuad: number;
}

/** Normal-force coefficient table: [angle of attack deg, Cn], 0..90, mirrored beyond. */
export type CnTable = readonly (readonly [number, number])[];

export interface RigSpec {
  /** Closest a square yard can be braced to the centreline (deg). */
  squareLimit: number;
  /** Closest a fore-and-aft sail can be sheeted (deg). */
  foreAftLimit: number;
  cnSquare: CnTable;
  cnForeAft: CnTable;
  /** Windage of hull, spars and rigging: drag area (m², Cd included) and its height (m). */
  windageArea: number;
  windageHeight: number;
  /** Calibration multiplier on all sail forces. */
  efficiency: number;
  /** Bracing speed (deg/s) for square yards and fore-and-aft sheets, for a trained crew. */
  braceRate: number;
  sheetRate: number;
  /**
   * Fore-and-aft sails are trimmed to leeward only (sailing/trim.ts, `bestBrace`). Without it a
   * sail squared right off may be hauled across to the weather side, where it draws the same.
   */
  leeSheets?: boolean;
  /**
   * Running, this group's fore-and-aft sails are set out on the side away from those of `of`, one sail each
   * side (goose-winged), so that they are not in their lee (sailing/trim.ts, `wingBrace`; tickets.md, T51). A
   * lug boat's fore lug (`head`) away from her main lug (`spanker`).
   */
  gooseWing?: { group: TrimGroupId; of: TrimGroupId };
}

export interface PresetEntry {
  sail: string;
  reef?: number;
}

/** Where a ship's boat is stowed (ships-boats.md, section 1, "Where they were stowed"). */
export type BoatStowage = "booms" | "quarter-davits" | "stern-davit";

/** A boat a ship carries, on her booms or at her davits (crew/boats.ts). */
export interface BoatSpec {
  id: string;
  name: string;
  lengthFt: number;
  /** The id of the vessel class she sails as when hoisted out. Left out, the boat is not in use. */
  vessel?: string;
  /**
   * Where she is stowed, which sets how she is got into the water and out of it (crew/boats.ts, T35): on the
   * booms amidships, hoisted out with the yard and stay tackles; or hanging at the quarter davits or a stern
   * davit, lowered from them. Left out, the booms.
   */
  stowage?: BoatStowage;
  /** Her crew, and the prize crews she carries and their men (the-convoy-orders.md, 5). Left out: ten, two of five. */
  crew?: number;
  prizeCrews?: number;
  prizeCrew?: number;
  /** Who commands her away, in the officers' words ("Mr Lisle"). Left out: Mr Lisle. */
  officer?: string;
  /**
   * A smaller boat sailing as a larger one's class (the jolly boat as the cutter, until a class of her own is
   * built: the user, 2026-12-11): a drag in the water at her middle that slows her on every point (m², the
   * area times its coefficient), and the share of that class's size she is drawn at.
   */
  drag?: number;
  drawn?: number;
  /**
   * Kept for the heavy work (the launch: laying out anchors, anchoring.md Decided here 23): sent to a prize or a
   * landing only when named, never chosen by the first lieutenant.
   */
  heavy?: true;
  /** She may ship the 12-pounder carronade in her bow, at the captain's word (boat-guns.ts, T292). */
  carronade?: true;
  /** Half-pounder swivels on her rails, always with her on a raid. */
  swivels?: number;
}

/** A captain's cabin: how far it is from the quarterdeck, and whether it is within hail of it. */
export interface CabinSpec {
  /** Seconds between the quarterdeck and the chart table, either way. */
  seconds: number;
  /** An order given in the cabin is heard on deck (shouted up through the skylight). */
  withinHail: boolean;
}

/**
 * A class's sweeps (docs/design/sweeps.md; ESTIMATES, docs/references/sweeps.md): how many, the men to each, the
 * seconds to get them out and to lay them in, and her speed (kn) in a flat calm with every sweep manned.
 */
export interface SweepsSpec {
  count: number;
  menEach: number;
  outSeconds: number;
  inSeconds: number;
  calmKn: number;
}

export interface ShipClass {
  id: string;
  name: string;
  notes: string;
  sources: readonly string[];
  historical: Record<string, number | string>;
  /** Her rate: the guns she is rated for, carronades not counted ("36-gun"). */
  guns: number;
  complement: number;
  /** Every gun she carries, by deck and side (ship/guns.ts). Left out, she carries none. */
  armament?: readonly GunSpec[];
  /** The guns she may shift to a chase port, and which (docs/design/chasers.md). Left out, none. */
  chasers?: readonly ChaseMount[];
  /** Her sweeps, long oars through ports low in her side, for a calm (docs/design/sweeps.md). Left out, she has none. */
  sweeps?: SweepsSpec;
  /**
   * An open boat under fore-and-aft sail, not a ship: her hands sit at their stations already,
   * and she has no yards to brace. She is tacked and worn as a boat is (crew/manoeuvres.ts).
   */
  boat?: boolean;
  /**
   * Her captain's cabin (the-chart-table.md, model 1): the seconds to go between the quarterdeck and
   * the chart table in the cabin, either way, and whether an order shouted below is heard on deck.
   * Every decked class has one; a boat has none.
   */
  cabin?: CabinSpec;
  /** Her anchors and cables (anchoring.md, M2; `steelTackle`). Left out, she cannot anchor. */
  groundTackle?: GroundTackle;
  /** The boats she carries. Left out, none. */
  boats?: readonly BoatSpec[];
  hull: HullSpec;
  rudder: RudderSpec;
  rig: RigSpec;
  /**
   * The closest her crew sail her full and by (true wind angle, degrees), where her polar alone would have her lie
   * closer (orders.ts, `estimateWeatherliness`). Left out, she lies where she makes most ground to windward. The
   * brig-sloop's six points (T141 part 2): her large fore-and-aft canvas keeps her going inside them, but a brig was
   * sailed by her square sails, and they lift there.
   */
  fullAndBy?: number;
  sections: readonly SparSection[];
  sails: readonly SailSpec[];
  presets: Readonly<Record<string, readonly PresetEntry[]>>;
  /**
   * Plans in the order sail was shortened as the wind rose, most canvas first: the steps of
   * "shorten sail" and "make more sail" (ship/plans.ts). Plans off it are reached by name.
   */
  sailLadder: readonly string[];
  /**
   * The master's fixed ladder for keeping a speed, finest first: which sails he shivers or lays aback,
   * one more at each rung. Left out, the frigate's (crew/speed-keeper.ts, `STATION_LADDER`, the mizzen
   * topsail first). A brig has no mizzen: she keeps station with her main topsail (the-first-command.md,
   * S6 step 3).
   */
  spillLadder?: readonly { group: TrimGroupId; mode: "luff" | "aback" }[];
  /**
   * Seconds she takes to answer a change of sail, as her master feels it. Left out, the frigate's 90
   * (crew/speed-keeper.ts, `ANSWER`): his waits after a change and his look ahead go by it.
   */
  answers?: number;
  /**
   * The party that does a sail's work aloft, where it is not its mast's topmen: by sail id, a lane of its own
   * (crew/sail-handling.ts). A brig's boom mainsail stands on her mainmast but is loosed and furled from the
   * deck and the boom, so the main topsail does not wait behind it (the-first-command.md, S6 step 5).
   */
  lanes?: Readonly<Record<string, string>>;
  /**
   * Her sail room (balance-and-spares.md, C2): left out, one spare of every sail but the royals and
   * studding sails; "few", a spare only of the sails no larger than a third of her largest (a privateer's
   * or coaster's small locker: the lugger's jib, lug topsails and mizzen lug).
   */
  locker?: "few";
}

/**
 * Where a sail stands (docs/design/working-the-sails.md): stowed; in its gear (clewed up, hauled
 * up, brailed or hauled down, but not stowed); set; or let fly, its sheets gone and flogging.
 */
export type SailStage = "furled" | "gear" | "set" | "flying";

export interface SailState {
  stage: SailStage;
  reef: number;
  /** Carried away with its spar. */
  lost: boolean;
  /** Torn: it draws no more, and is not set again. */
  split: boolean;
  /** Let fly by order (its sheets let go), not spilled for a clew-up: flogging at the higher risk. */
  letFly?: boolean;
  /** The share of its canvas shot through (0 to 1; gunnery.md, D8): it draws so much less. */
  holes?: number;
  /** Storm canvas bent in its place (ship/storm.ts; balance-and-spares.md, C8): less canvas, far stronger. */
  storm?: boolean;
}

/**
 * How a trim group is worked. `amidships`: a boom hauled to the centreline, as the spanker is in stays
 * (Luce, "Tacking"); the closest a sheet is otherwise hauled (`foreAftLimit`) is a headsail's, whose
 * sheet leads to the ship's side. `eased`: the braces checked in or the sheet eased a share of the way
 * from where the sail draws best to where it lifts (`TrimState.ease`, T222).
 */
export type TrimMode = "auto" | "hold" | "luff" | "aback" | "amidships" | "eased";

export interface TrimState {
  /** Chord angle from the centreline (deg), signed: + = sheeted to larboard (wind from starboard). */
  brace: number;
  mode: TrimMode;
  /** Mode `eased`: the share of the way from the best brace (0) to the one at which the sail lifts (1). */
  ease?: number;
}

/** The skill of the people handling the ship, 0 (lubberly) .. 1 (superb); 0.5 = average. */
export interface CrewSkill {
  /** The captain's seamanship. */
  seamanship: number;
  /** The sailing master's skill at trimming and working the ship. */
  master: number;
  /** How well drilled the ship's company is. */
  training: number;
  /** How well drilled at the great guns, when it differs from `training` (docs/design/gunnery.md, model 2). */
  gunnery?: number;
  /**
   * The share of her sail-trimmers still at their stations (0 to 1; left out, all): men ruled out
   * of action thin them, and the sails and braces are worked slower (gunnery.md, D8).
   */
  hands?: number;
  /**
   * The share of her tacks mishandled by a coded captain's crew (docs/design/french-crews.md, T98): a drawn French
   * crew's, by its training (`staysMishandled` in crews.ts). Left out, every coded captain's one in seven.
   */
  stays?: number;
  /**
   * A slack ship by the master's standing order (T120, orders/disguise.ts): her sails trimmed as carelessly as a
   * coaster's, to look one. Left out, trimmed as her people can.
   */
  slack?: true;
}

export const AVERAGE_CREW: CrewSkill = { seamanship: 0.5, master: 0.5, training: 0.5 };

/**
 * A raw company under capable officers: the Circe's in the sham fight (gunnery.md, D7). Her
 * captain and master know their work; her people are lubbers at the sails and the guns
 * (ESTIMATES).
 */
export const RAW_CREW: CrewSkill = { seamanship: 0.6, master: 0.5, training: 0.15, gunnery: 0.15 };

/**
 * A pull from outside a ship (anchoring.md, M1): a force in the world's frame (N east and north) at a point
 * of her (m forward of midships, m to starboard), and what pulls: a tow line, a cable, a spring, the sea's
 * drift on a ship riding at anchor.
 */
export interface Pull {
  from: "tow" | "cable" | "spring" | "hawser" | "sea" | "sweeps" | "oars" | "hold";
  fx: number;
  fy: number;
  x: number;
  y: number;
}

export interface ShipState {
  classId: string;
  name: string;
  /** Position (m) in the local frame: x east, y north. */
  x: number;
  y: number;
  heading: number; // deg true
  u: number; // surge, m/s through the water (+ ahead)
  v: number; // sway, m/s (+ to starboard)
  r: number; // yaw rate, rad/s (+ turning to starboard)
  rudder: number; // deg actual (+ turns the ship to starboard)
  rudderCmd: number; // deg ordered
  heel: number; // deg (+ = heeled to starboard)
  /** Water taken in through shot holes (kg; real damage, orders/water.ts): her weight and her resistance. Left out, none. */
  water?: number;
  sails: Record<string, SailState>;
  /** Spare sails in the sail room, by sail (crew/bending.ts); left out, the full locker: one spare of every sail but the light ones. */
  locker?: Record<string, number>;
  /** Spares already roused up from the sail room into the tops, ready to bend (balance-and-spares.md, C5); one each, counted in `locker`. */
  roused?: Record<string, true>;
  trim: Record<TrimGroupId, TrimState>;
  sectionsLost: Record<string, boolean>;
  /**
   * Things in the water fast to her, each dragging against the flow past her hull at its point (the
   * wreck of a fallen mast, the-wreck.md): where (body axes, m: x forward, y to starboard) and its drag
   * area (Cd·A, m²). Absent when nothing drags.
   */
  dragging?: Drag[];
  /** Spars wounded by shot: each section's remaining share of its strength (gunnery.md, D8). Left out, whole. */
  wounded?: Record<string, number>;
  /**
   * She is being tacked or worn (set by the crew, crew/master.ts): the hands have the braces in hand
   * and no yard lies aback for long, so a mast's weakness from ahead (`SparSection.fromAhead`) is not
   * counted. It is counted for a yard braced aback and left so: hove to, or backed by order
   * (laying-aback.md, "As built"). Left out otherwise.
   */
  inStays?: boolean;
  /** Masts whose stays are cut: each section at half its strength until knotted (raking-fire.md, R4). */
  unstayed?: Partial<Record<MastId, boolean>>;
  /** Masts held by a preventer set up in place of a stay shot away, until it is knotted (the-wreck.md). */
  preventer?: Partial<Record<MastId, boolean>>;
  /**
   * The pulls from outside her, a tow line's or a cable's (towing.md; anchoring.md, M1), summed in the
   * sailing step. Cleared and set again before each step by whoever pulls (`clearPulls`, `addPull`).
   */
  pulls?: Pull[];
  /**
   * Aground (the-coast.md, model 3; orders/ground.ts): since when, where her keel bears (the forefoot,
   * midships or the heel), the water she lacks (m), the weight the ground bears (`borne`, in newtons: not a
   * compass bearing; T89 read it as one), what it is, and when
   * she bilged on rock, if she has. Absent while she floats.
   */
  aground?: { since: number; at: "forefoot" | "midships" | "heel"; lacking: number; borne: number; bottom: "mud" | "sand" | "shell" | "gravel" | "rock" | "unknown" | "fine sand" | "coarse sand" | "stones" | "weed"; bilged?: number };
  /** Her pitch's phase (rad) at `t` (s), and the frequency she meets the waves at (rad/s): kept so it never jumps (sailing/pitch.ts). */
  pitchClock?: { t: number; phase: number; w: number };
  /** Trim groups whose braces or sheets are cut: the yards and sails hold as they are until knotted (D8). */
  fouled?: Partial<Record<TrimGroupId, boolean>>;
  /** The rudder's rate as a share of the class's: 0.4 steered by relieving tackles with the wheel shot away (D8). */
  steering?: number;
  /** 0 = clean copper, 1 = fully foul. */
  fouling: number;
  crew: CrewSkill;
  /** Random yaw acceleration from the sea (rad/s²); a correlated process, kept in state for replay. */
  /** Phase (rad) of the sea's yaw forcing, an oscillation near the wave period. */
  seaYawPhase: number;
  /** Its current amplitude (yaw rate, rad/s), which wanders slowly. */
  seaYawAmp: number;
}

/** A thing dragging in the water fast to a ship (`ShipState.dragging`). */
export interface Drag {
  id: string;
  /** Where it holds to her (body axes, m: x forward of midships, y to starboard). */
  x: number;
  y: number;
  /** Its drag area: drag coefficient times area (m²). */
  cdA: number;
  /** It drags only against her way along her keel, not against her leeway (a small boat's own drag: BoatSpec.drag). */
  keel?: true;
}

/** A gun she may shift to a chase port: its id in her armament, and the port, at the bow or the stern (docs/design/chasers.md). */
export interface ChaseMount {
  gun: string;
  port: "bow" | "stern";
  /**
   * A bridle port on a gun deck, under a deck above (docs/references/chase-guns.md): it bears about right
   * ahead and is shut in a seaway. Absent, the gun stands on an open deck (a forecastle, or a flush deck's
   * bow ports in the bulwarks): it bears from a little across the stem to four points on its own bow, and
   * cannot be worked in a heavy head sea.
   */
  under?: true;
}
