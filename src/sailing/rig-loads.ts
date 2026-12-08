/** Spar section strengths and the stress the sails put on them. */
import { RHO_AIR, knots } from "../core/units.ts";
import type { Rng } from "../core/rng.ts";
import { carryAway } from "../ship/ship.ts";
import type { ShipClass, ShipState } from "../ship/types.ts";

export const CN_RATING = 1.2; // Cn assumed when rating a spar: full sail, wind square on the cloth
const strengthCache = new WeakMap<ShipClass, Record<string, number>>();

/** Load (N) at which each section is at its limit: full sail on it and above at its rated wind. */
export function sectionStrengths(cls: ShipClass): Record<string, number> {
  const cached = strengthCache.get(cls);
  if (cached) return cached;
  const out: Record<string, number> = {};
  for (const sec of cls.sections) {
    const area = cls.sails
      .filter((s) => {
        if (s.studding) return false; // studding sails add load, not strength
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

/** A mast with a stay cut keeps this share of its strength (raking-fire.md, R4; ESTIMATE). */
export const UNSTAYED = 0.5;

/** Each section's share of its strength left: its wounds, and half for a mast with a stay cut; left out where whole. */
export function strengthLeft(cls: ShipClass, ship: ShipState): Record<string, number> | undefined {
  if (!ship.wounded && !ship.unstayed) return undefined;
  const out: Record<string, number> = { ...(ship.wounded ?? {}) };
  for (const sec of cls.sections) if (ship.unstayed?.[sec.mast]) out[sec.id] = (out[sec.id] ?? 1) * UNSTAYED;
  return out;
}

/** Stress ratio per section (1 = at its limit), from each sail's force magnitude (N). */
export function sectionStress(cls: ShipClass, sailForce: Record<string, number>, lost: Record<string, boolean>, wounded?: Record<string, number>): Record<string, number> {
  const strength = sectionStrengths(cls);
  const out: Record<string, number> = {};
  for (const sec of cls.sections) {
    if (lost[sec.id]) continue;
    let load = 0;
    for (const sail of cls.sails) {
      const on = cls.sections.find((x) => x.id === sail.section)!;
      if (on.mast === sec.mast && on.level >= sec.level) load += sailForce[sail.id] ?? 0;
    }
    out[sec.id] = load / (strength[sec.id]! * Math.max(0.05, wounded?.[sec.id] ?? 1));
  }
  return out;
}

/**
 * Hazard rate (per second) of a section carrying away at a given stress ratio. Zero at or below
 * the limit; ~10 minutes of grace at 10% over, ~1 minute at 30% over, ~20 s at 50% over.
 */
export function carryAwayRate(stress: number): number {
  return stress <= 1 ? 0 : 0.21 * Math.pow(stress - 1, 2.1);
}

export interface CarriedAway {
  section: string;
  sections: string[];
  sails: string[];
}

/** Roll for each overloaded section; anything that goes is carried away (with all above it). */
export function rigCheck(ship: ShipState, cls: ShipClass, stress: Record<string, number>, dt: number, rng: Rng): CarriedAway[] {
  const out: CarriedAway[] = [];
  for (const sec of cls.sections) {
    const s = stress[sec.id];
    if (s === undefined || ship.sectionsLost[sec.id]) continue;
    const rate = carryAwayRate(s);
    if (rate > 0 && rng.chance(1 - Math.exp(-rate * dt), `rig.carryAway.${sec.id}`)) {
      const before = new Set(Object.entries(ship.sails).filter(([, v]) => v.lost).map(([k]) => k));
      const sections = carryAway(ship, cls, sec.id);
      const sails = Object.entries(ship.sails).filter(([k, v]) => v.lost && !before.has(k)).map(([k]) => k);
      out.push({ section: sec.id, sections, sails });
    }
  }
  return out;
}
