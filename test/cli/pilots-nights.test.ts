/** The pilot's channel on each of the career's three nights (docs/design/the-night-joined.md, J1): the hour she begins, what the tide allows, and what the orders say of it. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { barWater, marksSeen } from "../../src/orders/channel.ts";
import { ferryLeft, onBeach, soldiersOf } from "../../src/orders/ferry.ts";
import { mayComeAgain } from "../../src/orders/surf-counsel.ts";
import { parseArgs } from "../../src/cli/args.ts";
import { startLevel } from "../../src/cli/game.ts";
import type { World } from "../../src/orders/world.ts";

const at = (h: number, m = 0) => (h + m / 60 - 8) * 3600, notes = (w: World) => w.levelOrders!.notes!.map((n) => `${n.head}: ${n.text}`).join("\n");
const seen = (w: World, t: number) => { const was = w.t; w.t = t; const s = marksSeen(w); w.t = was; return s; };

describe("the three nights", () => {
  it("the 28th: she begins in good time for an hour of water with the marks in sight", () => {
    const w = pilotsLevel(1, 28), b = barWater(w)!; expect(new Date(w.epoch!).getUTCDate()).toBe(28);
    expect(b.from).toBeGreaterThan(at(15, 30)); expect(b.from).toBeLessThan(at(15, 50)); expect(b.from - w.t).toBeGreaterThan(50 * 60); expect(b.from - w.t).toBeLessThan(75 * 60);
    expect(seen(w, b.from + 55 * 60)).toBe(true); expect(mayComeAgain(w)).toBe(true);
    expect(notes(w)).toMatch(/twenty minutes to four|about twenty to four|half past three|quarter to four/);
  });
  it("the 29th is as it was", () => { const w = pilotsLevel(1), x = pilotsLevel(1, 29); expect(x.t).toBe(at(15, 15)); expect(JSON.stringify(x.levelOrders)).toBe(JSON.stringify(w.levelOrders)); expect(w.levelOrders!.notes![0]!.head).toMatch(/quarter past three/); });
  it("the 30th: no water till the marks are gone, and the orders and the master say to lie outside", () => {
    const w = pilotsLevel(1, 30), b = barWater(w)!; expect(seen(w, b.from)).toBe(false); expect(mayComeAgain(w)).toBe(false);
    expect(notes(w)).toMatch(/not be taken in|cannot be taken in/); expect(notes(w)).toMatch(/last night of the three/); expect(notes(w)).not.toMatch(/hour and a half of light/);
  });
  it("the order is Captain d'Auvergne's for all three, given at the castle before she sailed, and does not call the night the 29th", () => {
    for (const n of [28, 29, 30] as const) { const said = pilotsLevel(1, n).levelOrders!.lines.join(" "); expect(said).toMatch(/28th, the 29th or the 30th instant/); expect(said).toMatch(/the 24th of November, 1796/); }
  });
});

it("the soldiers who were brought off on an earlier night are aboard already", () => {
  const w = pilotsLevel(1, 29, { again: true, brought: 16 }); expect(soldiersOf(w)!.ferried!.aboard).toBe(16); expect(ferryLeft(w)).toBe(104); expect(onBeach(w)).toBe(104);
  expect(notes(w)).toMatch(/[Ss]ixteen of them are aboard/);
});

it("the last night's opening does not ask for the line in and the pool, when she cannot be taken in", () => {
  const opens = (night: 28 | 30) => { const g = startLevel("pilots-channel", { seed: 1, autoPause: "normal", station: null, night, save: null }); if ("error" in g) throw new Error(g.error); return g.lines[0]!; };
  expect(opens(28)).toMatch(/first work out on the chart the entry, the line in and the pool/); expect(opens(30)).not.toMatch(/line in and the pool/); expect(opens(30)).toMatch(/first settle on the chart where she is to lie/);
});

it("--night plays it by itself, and only the nights there are", () => {
  expect(parseArgs(["pilots-channel", "--night", "28"]).night).toBe(28); expect(() => parseArgs(["pilots-channel", "--night", "27"])).toThrow(/28/);
  const g = startLevel("pilots-channel", { seed: 1, autoPause: "normal", station: null, night: 28, save: null }); if ("error" in g) throw new Error(g.error); expect(new Date(g.session.clock.world.epoch!).getUTCDate()).toBe(28);
  expect(g.lines.join("\n")).toMatch(/28th of November/);
});
