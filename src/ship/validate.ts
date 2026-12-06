import { TRIM_GROUPS, type ShipClass } from "./types.ts";
import { presetArea } from "./ship.ts";

/** Returns a list of problems with a ship class definition (empty = valid). */
export function validateClass(cls: ShipClass): string[] {
  const errors: string[] = [];
  const sectionIds = new Set<string>();
  for (const s of cls.sections) {
    if (sectionIds.has(s.id)) errors.push(`duplicate section ${s.id}`);
    sectionIds.add(s.id);
  }
  const sailIds = new Set<string>();
  for (const sail of cls.sails) {
    if (sailIds.has(sail.id)) errors.push(`duplicate sail ${sail.id}`);
    sailIds.add(sail.id);
    if (!sectionIds.has(sail.section)) errors.push(`sail ${sail.id} on missing section ${sail.section}`);
    if (!TRIM_GROUPS.includes(sail.trim)) errors.push(`sail ${sail.id} has bad trim group ${sail.trim}`);
    if (!(sail.area > 0)) errors.push(`sail ${sail.id} has no area`);
    if (sail.reefFactors[0] !== 1) errors.push(`sail ${sail.id} reefFactors must start at 1`);
  }
  for (const [name, entries] of Object.entries(cls.presets)) {
    for (const e of entries) {
      const sail = cls.sails.find((s) => s.id === e.sail);
      if (!sail) errors.push(`preset "${name}" names unknown sail ${e.sail}`);
      else if ((e.reef ?? 0) >= sail.reefFactors.length) errors.push(`preset "${name}" reefs ${e.sail} too far`);
    }
  }
  const plans = new Set(Object.keys(cls.presets));
  const ladder = cls.sailLadder.filter((name) => {
    if (!plans.has(name)) errors.push(`sail ladder names unknown plan "${name}"`);
    return plans.has(name);
  });
  for (let i = 1; i < ladder.length; i++) {
    if (presetArea(cls, ladder[i]!) >= presetArea(cls, ladder[i - 1]!)) {
      errors.push(`sail ladder: "${ladder[i]}" carries no less canvas than "${ladder[i - 1]}"`);
    }
  }
  return errors;
}
