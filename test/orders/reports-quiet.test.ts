/**
 * Playtest (2026-12-11, the warning-shot game at seed 3): "Our canvas is holed in two places, sir" every minute and
 * twice in one; "The foremast is wounded" told twice in two minutes; "One foot three inches in the well, sir, and
 * holding steady" every ten minutes all day. The master tells holed canvas at most every five minutes, all of it
 * together; a mast struck again is told by the strength it has left (T105); the carpenter keeps quiet about a steady well with
 * every hole plugged, except at the half hour.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { noteFindings, tellFindings } from "../../src/orders/damage.ts";
import type { Ruling } from "../../src/orders/rulings.ts";
import { stepWater } from "../../src/orders/water.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "vigilante", kind: "through", men: 0, ...r });
const D18 = 0.127;

function run(w: World, s: number, each?: (i: number) => void): string[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { each?.(i); w.t += 0.5; out.push(...stepWater(w, ours(w), 0.5), ...tellFindings(w, ours(w))); }
  return out.map((e) => describeEvent(e, w) ?? "").filter(Boolean);
}

describe("the reports of damage, not said over and over", () => {
  it("holed canvas from a broadside every half minute: told once, then not again for five minutes, all together", () => {
    const w = createFirstCommand(1);
    const said = run(w, 400, (i) => { if (i % 60 === 0) noteFindings(w, ours(w), [ruling({ kind: "sail", sail: "fore-topsail" }), ruling({ kind: "sail", sail: "main-course" })]); });
    const holed = said.filter((l) => /canvas is holed/.test(l));
    expect(holed).toHaveLength(2);
    expect(holed[0]).toMatch(/Our canvas is holed in two places, sir\./);
    expect(holed[1]).toMatch(/Our canvas is holed in (\w+ )+places, sir\./);
  });

  it("a mast struck a second time is told by what it has left (T105: no longer counted in shots)", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [ruling({ kind: "mast", mast: "fore", section: "fore-lower", took: 0.1, left: 0.9 })]);
    const first = run(w, 400).filter((l) => /foremast/.test(l));
    noteFindings(w, ours(w), [ruling({ kind: "mast", mast: "fore", section: "fore-lower", took: 0.2, left: 0.7 })]);
    const second = run(w, 400).filter((l) => /foremast/.test(l));
    expect(first).toEqual(["Carpenter: The foremast is struck, sir: no great harm."]);
    expect(second).toEqual(["Carpenter: The foremast is wounded, sir. She'll stand if we spare her."]);
  });

  it("two strikes in the same mast told together are one line", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [ruling({ kind: "mast", mast: "main", section: "main-lower", took: 0.3, left: 0.7 }), ruling({ kind: "mast", mast: "main", section: "main-lower", took: 0.2, left: 0.5 })]);
    expect(run(w, 400).filter((l) => /mainmast/.test(l))).toEqual(["Carpenter: The mainmast is badly wounded, sir: she'll not bear much sail on it. She wants fishing."]);
  });

  it("a steady well with every hole plugged: said at the half hour, not every ten minutes", () => {
    const w = createFirstCommand(1);
    noteFindings(w, ours(w), [ruling({ leak: true, hole: { z: -0.5, side: "starboard", d: D18 } })]);
    ours(w).rulings!.holes![0]!.unreachable = false;
    const said = run(w, 3 * 3600).filter((l) => /in the well/.test(l));
    const steady = said.filter((l) => /holding steady/.test(l));
    expect(steady.length).toBeGreaterThan(0);
    expect(steady.length).toBeLessThanOrEqual(6);
  });
});
