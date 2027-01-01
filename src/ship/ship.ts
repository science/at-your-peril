/** Ship instances: creation, sail plans, carrying away. */
import type { MastId, SailSpec, SailState, ShipClass, ShipState, TrimGroupId } from "./types.ts";
import { AVERAGE_CREW, TRIM_GROUPS, type CrewSkill } from "./types.ts";
import { stormArea } from "./storm.ts";

export function createShip(
  cls: ShipClass,
  opts: { name: string; x?: number; y?: number; heading?: number; preset?: string; speed?: number; crew?: CrewSkill },
): ShipState {
  const ship: ShipState = {
    classId: cls.id,
    name: opts.name,
    x: opts.x ?? 0,
    y: opts.y ?? 0,
    heading: opts.heading ?? 0,
    u: opts.speed ?? 0,
    v: 0,
    r: 0,
    rudder: 0,
    rudderCmd: 0,
    heel: 0,
    sails: Object.fromEntries(cls.sails.map((s): [string, SailState] => [s.id, { stage: "furled", reef: 0, lost: false, split: false }])),
    trim: Object.fromEntries(TRIM_GROUPS.map((g) => [g, { brace: 60, mode: "auto" as const }])) as Record<
      TrimGroupId,
      { brace: number; mode: "auto" }
    >,
    sectionsLost: Object.fromEntries(cls.sections.map((s) => [s.id, false])),
    fouling: 0,
    seaYawPhase: 0,
    seaYawAmp: 0,
    crew: { ...(opts.crew ?? AVERAGE_CREW) },
  };
  if (opts.preset) applyPreset(ship, cls, opts.preset);
  return ship;
}

export const presetNames = (cls: ShipClass): string[] => Object.keys(cls.presets);

/** The full sail state a preset describes; sails not named are furled. */
/** A sail as her people name it: its name in her class, else its id in words. */
export function sailName(cls: ShipClass, id: string): string {
  return cls.sails.find((s) => s.id === id)?.name ?? id.replace(/-/g, " ");
}

/** The sail that plays the spanker's part, by her own name for it: a frigate's spanker, a brig's boom mainsail (the-first-command.md, S6 step 6). */
export function spankerName(cls: ShipClass): string {
  return cls.sails.find((s) => s.trim === "spanker")?.name ?? "spanker";
}

export function resolvePreset(cls: ShipClass, preset: string): Record<string, { set: boolean; reef: number }> {
  const entries = cls.presets[preset];
  if (!entries) throw new Error(`unknown sail plan "${preset}"`);
  const plan = Object.fromEntries(cls.sails.map((s) => [s.id, { set: false, reef: 0 }]));
  for (const e of entries) plan[e.sail] = { set: true, reef: e.reef ?? 0 };
  return plan;
}

/** A plan as `resolvePreset` gives it, frozen: one for each sail of the class, in the class's order. */
export type PresetPlan = Readonly<Record<string, Readonly<{ set: boolean; reef: number }>>>;
const plansKept = new WeakMap<ShipClass, Record<string, PresetPlan>>();

/**
 * A preset's plan, worked out once for each class and kept, frozen (T16): for reading. A caller that
 * changes the plan it is given takes `resolvePreset`'s fresh one.
 */
export function presetPlan(cls: ShipClass, preset: string): PresetPlan {
  let kept = plansKept.get(cls);
  if (!kept) plansKept.set(cls, kept = {});
  if (Object.hasOwn(kept, preset)) return kept[preset]!;
  const plan = resolvePreset(cls, preset);
  for (const p of Object.values(plan)) Object.freeze(p);
  return kept[preset] = Object.freeze(plan);
}

/** The plan she has set but for her courses, which hang in their gear; null with any course set, or none of her plans without them. */
export function hauledFrom(ship: ShipState, cls: ShipClass): string | null {
  const courses = cls.sails.filter((s) => s.id.endsWith("-course")).map((s) => s.id);
  if (!courses.length || courses.some((id) => isSet(ship.sails[id]!) || ship.sails[id]!.lost || ship.sails[id]!.split)) return null;
  const sails = { ...ship.sails };
  for (const id of courses) sails[id] = { ...sails[id]!, stage: "set" };
  return presetSet({ ...ship, sails }, cls);
}

/** The sail plan she has set now, if it is one of the class's presets (lost sails aside); else null. */
export function presetSet(ship: ShipState, cls: ShipClass): string | null {
  for (const name of presetNames(cls)) {
    const plan = presetPlan(cls, name);
    const match = cls.sails.every((s) => {
      const now = ship.sails[s.id]!, want = plan[s.id]!;
      const set = isSet(now);
      return set === (want.set && !now.lost && !now.split) && (!set || now.reef === want.reef);
    });
    if (match) return name;
  }
  return null;
}

/**
 * The easy working sail of a class: what she gets under way, heaves to and lies about under. A square-rigger's topsails; for a vessel
 * without that plan, a lugger or a boat, her lugs with a reef in them, about as much of her canvas; failing both, the third step of her ladder.
 */
export function easySail(cls: ShipClass): string {
  return ["topsails", "reefed lugs"].find((p) => p in cls.presets) ?? cls.sailLadder[Math.min(2, cls.sailLadder.length - 1)]!;
}

/** Set a preset instantly (scenario setup; in play the crew does this over time). Lost sails stay lost. */
export function applyPreset(ship: ShipState, cls: ShipClass, preset: string): void {
  const plan = presetPlan(cls, preset);
  for (const [id, p] of Object.entries(plan)) {
    const s = ship.sails[id]!;
    s.stage = p.set && !s.lost && !s.split ? "set" : "furled";
    s.reef = p.reef;
  }
}

/** A group of sails that does not draw as it might: shivered or let fly, laid aback, or eased to hold a speed (T222). */
export const isSpilled = (ship: ShipState, group: TrimGroupId): boolean => ["luff", "aback", "eased"].includes(ship.trim[group].mode);

/** Set and drawing: set, and neither carried away nor split. */
export function isSet(state: SailState): boolean {
  return state.stage === "set" && !state.lost && !state.split;
}

/** How many reef bands a sail has, a balance reef not counted: close-reefed is this many taken in. */
export function reefBands(spec: SailSpec): number {
  return spec.reefFactors.length - (spec.reefCeX ? 2 : 1);
}

/** The canvas a sail spreads to the wind (m², reefs taken in): nothing unless it is set. */
export function effectiveSailArea(spec: SailSpec, state: SailState): number {
  return isSet(state) ? planSailArea(spec, { set: true, reef: state.reef }) * (1 - (state.holes ?? 0)) * (state.storm ? stormArea(spec) : 1) : 0;
}

/** The canvas a plan's entry for a sail spreads (m², reefs taken in), whole sail assumed. */
export function planSailArea(spec: SailSpec, entry: { set: boolean; reef: number }): number {
  if (!entry.set) return 0;
  return spec.area * (spec.reefFactors[entry.reef] ?? spec.reefFactors[spec.reefFactors.length - 1]!);
}

/** The canvas a plan sets (m², reefs taken in), whole sails assumed. */
export function presetArea(cls: ShipClass, preset: string): number {
  const plan = presetPlan(cls, preset);
  return cls.sails.reduce((sum, spec) => sum + planSailArea(spec, plan[spec.id]!), 0);
}

export function setSailArea(ship: ShipState, cls: ShipClass): number {
  return cls.sails.reduce((sum, spec) => sum + effectiveSailArea(spec, ship.sails[spec.id]!), 0);
}

/**
 * A spar section carries away, taking every higher section on the same mast and all sails on them.
 * Returns the ids of the sections lost.
 */
export function carryAway(ship: ShipState, cls: ShipClass, sectionId: string): string[] {
  const section = cls.sections.find((s) => s.id === sectionId);
  if (!section) throw new Error(`unknown section ${sectionId}`);
  const lost = cls.sections
    .filter((s) => s.mast === section.mast && s.level >= section.level && !ship.sectionsLost[s.id])
    .map((s) => s.id);
  for (const id of lost) ship.sectionsLost[id] = true;
  for (const sail of cls.sails) {
    if (lost.includes(sail.section)) {
      ship.sails[sail.id] = { stage: "furled", reef: 0, lost: true, split: false };
    }
  }
  return lost;
}

const MAST_NAMES: Record<string, string> = { fore: "fore", main: "main", mizzen: "mizzen" };

/** "fore-topgallant" → "fore topgallant mast", "main-lower" → "mainmast". */
export function sectionName(id: string): string {
  if (id === "bowsprit" || id === "jibboom") return id === "jibboom" ? "jib-boom" : "bowsprit";
  const [mast, level] = id.split("-") as [string, string];
  const m = MAST_NAMES[mast] ?? mast;
  if (level === "lower") return mast === "mizzen" ? "mizzen mast" : `${m}mast`;
  if (level === "top") return `${m} topmast`;
  return `${m} topgallant mast`;
}

/**
 * Where a mast stands (m forward of midships). A square-rigged mast is at its yards' centre. A mast
 * with only fore-and-aft sail on it (a boat's lug) stands ahead of the sail's centre of effort, by
 * about a quarter of the sail's breadth. The bowsprit's heel is at the stem.
 */
export function mastStation(cls: ShipClass, id: MastId): number {
  if (id === "bowsprit") return cls.hull.lwl / 2;
  const square = cls.sails.find((s) => s.mast === id && s.kind === "square");
  if (square) return square.ceX;
  return Math.max(...cls.sails.filter((s) => s.mast === id).map((s) => s.ceX + 0.25 * Math.sqrt(s.area)));
}
