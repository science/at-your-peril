/** The pilot's channel has one night, the 28th of November (the user, 2026-12-28; docs/design/the-night-joined.md, "One night"): missed, the men on that beach are lost and the service has failed. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { barWater, marksSeen } from "../../src/orders/channel.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { mayComeAgain, tooHardNow } from "../../src/orders/surf-counsel.ts";
import { parseArgs } from "../../src/cli/args.ts";
import { startLevel } from "../../src/cli/game.ts";
import type { World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const fresh = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h + m / 60 - 8) * 3600, orders = (w: World) => [...w.levelOrders!.lines, ...w.levelOrders!.notes!.map((n) => `${n.head}: ${n.text}`)].join("\n");
const seen = (w: World, t: number) => { const was = w.t; w.t = t; const s = marksSeen(w); w.t = was; return s; };
const OTHER_NIGHT = /tomorrow|another night|next night|three nights|29th or|the 30th|last night of/i;
const game = (w: World) => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });

describe("the one night", () => {
  it("is the 28th: she begins in good time for an hour of water with the marks in sight", () => {
    const w = fresh(), b = barWater(w)!; expect(new Date(w.epoch!).getUTCDate()).toBe(28);
    expect(b.from).toBeGreaterThan(at(15, 30)); expect(b.from).toBeLessThan(at(15, 50)); expect(b.from - w.t).toBeGreaterThan(50 * 60); expect(b.from - w.t).toBeLessThan(75 * 60);
    expect(seen(w, b.from + 55 * 60)).toBe(true);
  });
  it("there is no coming again", () => expect(mayComeAgain(fresh())).toBe(false));
  it("a boat may land upon that beach", () => { // all the evening, over sixteen seeds: scripts/one-night-sea.ts
    const s = game(fresh()); expect(tooHardNow(s.clock.world)).toBe(false); execute(s, "wait 10"); expect(tooHardNow(s.clock.world)).toBe(false);
  });
  it("the orders name it, and say that there is no other; the why of it is M. de Kergoat's to tell (test/cli/pilots-orders.test.ts)", () => {
    const said = orders(fresh()); expect(said).toMatch(/night of the 28th instant, and in no other/); expect(said).not.toMatch(OTHER_NIGHT);
    expect(said).toMatch(/no surf|smooth/);
  });
  it("--night takes the 28th alone for it", () => {
    expect(parseArgs(["pilots-channel", "--night", "28"]).night).toBe(28); expect(() => parseArgs(["pilots-channel", "--night", "29"])).toThrow(/one night/);
    const g = startLevel("pilots-channel", { seed: 1, autoPause: "normal", station: null, night: 29, save: null }); if ("error" in g) throw new Error(g.error);
    expect(new Date(g.session.clock.world.epoch!).getUTCDate()).toBe(28); expect(g.lines.join("\n")).toMatch(/28th of November/); expect(g.lines.join("\n")).not.toMatch(OTHER_NIGHT);
  });
});

describe("the night given up", () => {
  const giveUp = () => { const s = game(fresh()); return { s, asked: execute(s, "come back tomorrow").join("\n") }; };
  it("he is told what it means, and asked first", () => {
    const { s, asked } = giveUp(); expect(asked).toMatch(/no other night/); expect(asked).toMatch(/hundred and twenty/); expect(asked).toMatch(/\?/); expect(s.dayEnded).toBeFalsy();
  });
  it("on his yes the men are lost, and nobody speaks of trying again tomorrow", () => {
    const { s } = giveUp(), end = execute(s, "yes").join("\n"); expect(s.dayEnded).toBe(true); expect(end).toMatch(/daybreak/); expect(end).toMatch(/shot/); expect(end).not.toMatch(/tomorrow|three nights|on the next/);
    expect(soldiersOf(s.clock.world)!.ferried!.aboard).toBe(0);
  });
  it("the water gone from the beach with nobody landed, the first lieutenant says that it was the only night", () => {
    const w = fresh(); w.t = at(19, 35); const said = execute(game(w), "wait 5").join("\n"); expect(said).toMatch(/water's gone from before that beach/); expect(said).toMatch(/no other night/); expect(said).not.toMatch(/tomorrow|three nights/);
  });
});

it("two lights mean nothing upon that beach: he says so, and shows none", () => {
  const w = fresh(); w.t = at(17, 35); const s = game(w); execute(s, "darken ship"); execute(s, "wait 5"); const said = execute(s, "show two lights").join("\n");
  expect(said).toMatch(/one light/i); expect(said).not.toMatch(/tomorrow|not tonight/); expect(w.lanterns![0]!.answer).toBeUndefined();
});
