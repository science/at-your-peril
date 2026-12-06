/** Ship instances: creation, sail plans, carrying away. */
import type { SailSpec, SailState, ShipClass, ShipState, TrimGroupId } from "./types.ts";
import { AVERAGE_CREW, TRIM_GROUPS, type CrewSkill } from "./types.ts";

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
    sails: Object.fromEntries(cls.sails.map((s) => [s.id, { set: false, reef: 0, lost: false }])),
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
export function resolvePreset(cls: ShipClass, preset: string): Record<string, { set: boolean; reef: number }> {
  const entries = cls.presets[preset];
  if (!entries) throw new Error(`unknown sail plan "${preset}"`);
  const plan = Object.fromEntries(cls.sails.map((s) => [s.id, { set: false, reef: 0 }]));
  for (const e of entries) plan[e.sail] = { set: true, reef: e.reef ?? 0 };
  return plan;
}

/** The sail plan she has set now, if it is one of the class's presets (lost sails aside); else null. */
export function presetSet(ship: ShipState, cls: ShipClass): string | null {
  for (const name of presetNames(cls)) {
    const plan = resolvePreset(cls, name);
    const match = cls.sails.every((s) => {
      const now = ship.sails[s.id]!, want = plan[s.id]!;
      const set = now.set && !now.lost;
      return set === (want.set && !now.lost) && (!set || now.reef === want.reef);
    });
    if (match) return name;
  }
  return null;
}

/** Set a preset instantly (scenario setup; in play the crew does this over time). Lost sails stay lost. */
export function applyPreset(ship: ShipState, cls: ShipClass, preset: string): void {
  const plan = resolvePreset(cls, preset);
  for (const [id, p] of Object.entries(plan)) {
    const s = ship.sails[id]!;
    s.set = p.set && !s.lost;
    s.reef = p.reef;
  }
}

export function effectiveSailArea(spec: SailSpec, state: SailState): number {
  if (!state.set || state.lost) return 0;
  return spec.area * (spec.reefFactors[state.reef] ?? spec.reefFactors[spec.reefFactors.length - 1]!);
}

/** The canvas a plan sets (m², reefs taken in), whole sails assumed. */
export function presetArea(cls: ShipClass, preset: string): number {
  const plan = resolvePreset(cls, preset);
  return cls.sails.reduce((sum, spec) => sum + effectiveSailArea(spec, { ...plan[spec.id]!, lost: false }), 0);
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
      ship.sails[sail.id] = { set: false, reef: 0, lost: true };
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
