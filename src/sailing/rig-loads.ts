/** Spar section strengths and the stress the sails put on them. */
import { RHO_AIR, knots } from "../core/units.ts";
import type { ShipClass } from "../ship/types.ts";

const CN_RATING = 1.2; // Cn assumed when rating a spar: full sail, wind square on the cloth
const strengthCache = new WeakMap<ShipClass, Record<string, number>>();

/** Load (N) at which each section is at its limit: full sail on it and above at its rated wind. */
export function sectionStrengths(cls: ShipClass): Record<string, number> {
  const cached = strengthCache.get(cls);
  if (cached) return cached;
  const out: Record<string, number> = {};
  for (const sec of cls.sections) {
    const area = cls.sails
      .filter((s) => {
        const on = cls.sections.find((x) => x.id === s.section)!;
        return on.mast === sec.mast && on.level >= sec.level;
      })
      .reduce((a, s) => a + s.area, 0);
    const q = 0.5 * RHO_AIR * knots(sec.ratedWindKn) ** 2;
    out[sec.id] = Math.max(1, q * area * CN_RATING * cls.rig.efficiency);
  }
  strengthCache.set(cls, out);
  return out;
}

/** Stress ratio per section (1 = at its limit), from each sail's force magnitude (N). */
export function sectionStress(cls: ShipClass, sailForce: Record<string, number>, lost: Record<string, boolean>): Record<string, number> {
  const strength = sectionStrengths(cls);
  const out: Record<string, number> = {};
  for (const sec of cls.sections) {
    if (lost[sec.id]) continue;
    let load = 0;
    for (const sail of cls.sails) {
      const on = cls.sections.find((x) => x.id === sail.section)!;
      if (on.mast === sec.mast && on.level >= sec.level) load += sailForce[sail.id] ?? 0;
    }
    out[sec.id] = load / strength[sec.id]!;
  }
  return out;
}
