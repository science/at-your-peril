/** Spar section strengths and the stress the sails put on them. */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { RHO_AIR, knots } from "../core/units.ts";
import type { Rng } from "../core/rng.ts";
import { carryAway, effectiveSailArea } from "../ship/ship.ts";
import type { ShipClass, ShipState, TrimGroupId } from "../ship/types.ts";
import type { Current } from "../sea/effects.ts";
import { apparentWind } from "./apparent.ts";
import { abackBrace, cn } from "./trim.ts";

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
/** Held by a preventer in place of the stay, it has this share back (the-wreck.md, model 5; ESTIMATE). */
export const PREVENTER = 0.8;

/** Each section's share of its strength left: its wounds, half for a mast with a stay cut, and a fifth less held by a preventer; left out where whole. */
export function strengthLeft(cls: ShipClass, ship: ShipState): Record<string, number> | undefined {
  if (!ship.wounded && !ship.unstayed && !ship.preventer) return undefined;
  const out: Record<string, number> = { ...(ship.wounded ?? {}) };
  for (const sec of cls.sections) if (ship.unstayed?.[sec.mast]) out[sec.id] = (out[sec.id] ?? 1) * UNSTAYED;
  for (const sec of cls.sections) if (ship.preventer?.[sec.mast]) out[sec.id] = (out[sec.id] ?? 1) * PREVENTER;
  return out;
}

/**
 * Stress ratio per section (1 = at its limit), from each sail's force magnitude (N). `wounded` is each
 * section's share of its strength left (`strengthLeft`). A sail named
 * in `aback` presses its mast from ahead, and counts against each section at that section's
 * share of its strength (`SparSection.fromAhead`).
 */
export function sectionStress(
  cls: ShipClass, sailForce: Record<string, number>, lost: Record<string, boolean>, wounded?: Record<string, number>, aback?: Record<string, boolean>,
): Record<string, number> {
  return sectionStressOf(
    cls, cls.sails.map((sail) => sailForce[sail.id] ?? 0), lost, wounded,
    aback && cls.sails.map((sail) => (aback[sail.id] ? 1 : 0)),
  );
}

/**
 * `sectionStress` with each sail's force, and whether it is aback, given by the sail's place in the class's list
 * of sails and not by its name: the form the step keeps them in (T173 part 5). A sail that is not set has no force.
 * The loads are summed in the same order as ever, so the figures are the same to the last bit.
 */
export function sectionStressOf(
  cls: ShipClass, forces: ArrayLike<number>, lost: Record<string, boolean>, wounded?: Record<string, number>, aback?: ArrayLike<number>,
): Record<string, number> {
  const all = bearing(cls);
  const out: Record<string, number> = {};
  for (let n = 0; n < all.length; n++) {
    const { sec, at, strength } = all[n]!;
    if (lost[sec.id]) continue;
    let load = 0;
    if (aback) {
      const ahead = sec.fromAhead ?? 1;
      for (let i = 0; i < at.length; i++) load += forces[at[i]!]! / (aback[at[i]!] ? ahead : 1);
    } else {
      for (let i = 0; i < at.length; i++) load += forces[at[i]!]!;
    }
    out[sec.id] = load / (strength * Math.max(0.05, wounded?.[sec.id] ?? 1));
  }
  return out;
}

interface Bearing { sec: ShipClass["sections"][number]; at: Uint16Array; strength: number }
const bearingCache = new WeakMap<ShipClass, Bearing[]>();

/** Each section with its strength, and the places in the class's list of the sails that bear on it (on its mast, at its level or above), in that list's order. */
function bearing(cls: ShipClass): Bearing[] {
  let out = bearingCache.get(cls);
  if (out) return out;
  const strength = sectionStrengths(cls);
  out = cls.sections.map((sec) => ({
    sec,
    strength: strength[sec.id]!,
    at: Uint16Array.from(cls.sails.flatMap((sail, i) => {
      const on = cls.sections.find((x) => x.id === sail.section)!;
      return on.mast === sec.mast && on.level >= sec.level ? [i] : [];
    })),
  }));
  bearingCache.set(cls, out);
  return out;
}

/**
 * Hazard rate (per second) of a section carrying away at a given stress ratio. Zero at or below
 * the limit; ~10 minutes of grace at 10% over, ~1 minute at 30% over, ~20 s at 50% over.
 */
export function carryAwayRate(stress: number): number {
  return stress <= 1 ? 0 : 0.21 * Maths.pow(stress - 1, 2.1);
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
    if (rate > 0 && rng.chance(1 - Maths.exp(-rate * dt), `rig.carryAway.${sec.id}`)) {
      const before = new Set(Object.entries(ship.sails).filter(([, v]) => v.lost).map(([k]) => k));
      const sections = carryAway(ship, cls, sec.id);
      const sails = Object.entries(ship.sails).filter(([k, v]) => v.lost && !before.has(k)).map(([k]) => k);
      out.push({ section: sec.id, sections, sails });
    }
  }
  return out;
}

/** A mast is laid aback only if none of its sections would pass this stress (the master's margin). */
export const ABACK_SAFE = 0.9;
/** Hove to she lies about this far from the wind (degrees), where a sail aback stands squarer to it. */
const LYING_TO = 62;

/**
 * The stress each section of these masts would bear with its square sails laid flat aback now
 * (docs/design/laying-aback.md, L2): by the wind and her way as they are, on her heading and as
 * she would lie brought to the wind, whichever is worse. The courses are left out, for they are
 * hauled up before a mast is backed, and so are the sails named in `without`.
 */
export function abackStress(
  cls: ShipClass, ship: ShipState, env: { wind: { dir: number; speed: number }; current: Current }, groups: readonly TrimGroupId[], without: readonly string[] = [],
): Record<string, number> {
  const force: Record<string, number> = {}, aback: Record<string, boolean> = {};
  const twa = norm180(env.wind.dir - ship.heading);
  const headings = [ship.heading, env.wind.dir - Math.sign(twa || 1) * LYING_TO];
  for (const spec of cls.sails) {
    if (spec.kind !== "square" || !groups.includes(spec.trim) || without.includes(spec.id)) continue;
    if (cls.sections.find((x) => x.id === spec.section)!.level === 0) continue;
    const area = effectiveSailArea(spec, ship.sails[spec.id]!);
    if (area <= 0) continue;
    const height = Maths.pow(Math.max(spec.ceZ, 1) / 10, 1 / 7);
    let most = 0;
    for (const heading of headings) {
      const aw = apparentWind({ ...ship, heading }, env.wind, env.current, height);
      const brace = abackBrace(cls.rig, "square", aw.awa);
      most = Math.max(most, 0.5 * RHO_AIR * aw.aws * aw.aws * area * Math.abs(cn(cls.rig.cnSquare, aw.awa - brace)) * cls.rig.efficiency);
    }
    force[spec.id] = most;
    aback[spec.id] = true;
  }
  const all = sectionStress(cls, force, ship.sectionsLost, strengthLeft(cls, ship), aback);
  const out: Record<string, number> = {};
  for (const sec of cls.sections) if ((groups as readonly string[]).includes(sec.mast) && all[sec.id] !== undefined) out[sec.id] = all[sec.id]!;
  return out;
}

/**
 * What must come in before these masts are laid aback: the sails above the topsails, from the
 * highest down, until no section would pass `ABACK_SAFE`. `over` names the sections that would
 * pass it even then: her topsails alone are too much for the wind.
 */
export function sailsToTakeIn(
  cls: ShipClass, ship: ShipState, env: { wind: { dir: number; speed: number }; current: Current }, groups: readonly TrimGroupId[],
): { sails: string[]; over: string[] } {
  const level = (section: string) => cls.sections.find((x) => x.id === section)!.level;
  const sails: string[] = [];
  for (;;) {
    const stress = abackStress(cls, ship, env, groups, sails);
    const over = cls.sections.filter((s) => (stress[s.id] ?? 0) > ABACK_SAFE);
    if (!over.length) return { sails, over: [] };
    const next = cls.sails
      .filter((sp) => sp.kind === "square" && over.some((s) => s.mast === sp.mast) && groups.includes(sp.trim) && !sails.includes(sp.id)
        && level(sp.section) >= 2 && effectiveSailArea(sp, ship.sails[sp.id]!) > 0)
      .sort((a, b) => level(b.section) - level(a.section) || b.ceZ - a.ceZ)[0];
    if (!next) return { sails, over: over.map((s) => s.id) };
    sails.push(next.id);
  }
}
