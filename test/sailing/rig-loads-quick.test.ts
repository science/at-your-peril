/**
 * The stress on each spar section, made quicker (T16): the same figure, to the last bit, as the long
 * way it replaced (each sail's section looked for again, for every section). `toBe`, never close.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { sectionStrengths, sectionStress, sectionStressOf } from "../../src/sailing/rig-loads.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import type { ShipClass } from "../../src/ship/types.ts";

function longWay(cls: ShipClass, sailForce: Record<string, number>, lost: Record<string, boolean>, wounded?: Record<string, number>, aback?: Record<string, boolean>) {
  const strength = sectionStrengths(cls);
  const out: Record<string, number> = {};
  for (const sec of cls.sections) {
    if (lost[sec.id]) continue;
    let load = 0;
    for (const sail of cls.sails) {
      const on = cls.sections.find((x) => x.id === sail.section)!;
      if (on.mast === sec.mast && on.level >= sec.level) load += (sailForce[sail.id] ?? 0) / (aback?.[sail.id] ? sec.fromAhead ?? 1 : 1);
    }
    out[sec.id] = load / (strength[sec.id]! * Math.max(0.05, wounded?.[sec.id] ?? 1));
  }
  return out;
}

describe("sectionStress made quick", () => {
  it("gives every section the same stress as the long way, for every class, with sails missing, aback, sections lost and wounded", () => {
    const rng = new Rng(7);
    for (const cls of SHIP_CLASSES) {
      for (let trial = 0; trial < 200; trial++) {
        const force: Record<string, number> = {}, aback: Record<string, boolean> = {}, lost: Record<string, boolean> = {}, wounded: Record<string, number> = {};
        for (const s of cls.sails) {
          if (rng.next() < 0.8) force[s.id] = rng.next() * 1e5 * (rng.next() < 0.1 ? 0 : 1);
          if (rng.next() < 0.3) aback[s.id] = rng.next() < 0.8;
        }
        for (const sec of cls.sections) {
          lost[sec.id] = rng.next() < 0.1;
          if (rng.next() < 0.3) wounded[sec.id] = rng.next();
        }
        const cases: [Record<string, number> | undefined, Record<string, boolean> | undefined][] = [[undefined, undefined], [wounded, undefined], [undefined, aback], [wounded, aback]];
        for (const [w, a] of cases) {
          const want = longWay(cls, force, lost, w, a), got = sectionStress(cls, force, lost, w, a);
          expect(Object.keys(got)).toEqual(Object.keys(want));
          for (const k of Object.keys(want)) if (got[k] !== want[k]) expect({ cls: cls.id, k, got: got[k] }).toEqual({ cls: cls.id, k, got: want[k] });
          // The step's own form (T173 part 5): each sail's force and whether it is aback by the sail's place in the
          // class's list, not by its name. A sail with no force is nothing there, as it is left out by name.
          const forces = Float64Array.from(cls.sails, (sail) => force[sail.id] ?? 0);
          const flags = a ? Uint8Array.from(cls.sails, (sail) => (a[sail.id] ? 1 : 0)) : undefined;
          const byPlace = sectionStressOf(cls, forces, lost, w, flags);
          expect(Object.keys(byPlace)).toEqual(Object.keys(want));
          for (const k of Object.keys(want)) if (byPlace[k] !== want[k]) expect({ cls: cls.id, k, byPlace: byPlace[k] }).toEqual({ cls: cls.id, k, byPlace: want[k] });
        }
      }
    }
  });
});
