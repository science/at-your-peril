/**
 * The sailmaker asks for hands, and the repairs in hand in the god view (ticket T7; the user, 2026-12-11: "the
 * carpenter or an officer or sailmaker notices and begs for more crew"). Sails sent down to him wait their turn;
 * with two or more waiting he begs for hands through the first lieutenant; a party of hands doubles his pace.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { createBending } from "../../src/crew/bending.ts";
import { partyOf } from "../../src/orders/parties.ts";
import { orderRepair, SAIL_MEN } from "../../src/orders/repairs.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { snapshot } from "../../src/inspect/frame.ts";

function scene(): { s: Session; w: World } {
  const r = startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  const s = r.session, w = s.clock.world;
  for (const v of w.ships.slice(1)) v.ship.x += 100_000;
  w.damage = "real";
  const b = (ours(w).crew.bending ??= createBending());
  b.sailmaker.push({ sail: "fore-topsail", left: 1800 }, { sail: "main-topsail", left: 1800 });
  return { s, w };
}

describe("the sailmaker asks for hands", () => {
  it("two sails waiting on him: the first lieutenant puts it to the captain; yes sends four hands", () => {
    const { s, w } = scene();
    const out = execute(s, "wait 1").join("\n");
    expect(out).toContain("Mr Robert Ashby, first lieutenant: The sailmaker asks for hands, sir: two sails sent down to him, and he works them one at a time. Shall I give him four of the watch?");
    execute(s, "yes");
    expect(partyOf(ours(w), "sails")).toBeDefined();
  });

  it("with the hands his work goes twice as fast; done, they go back", () => {
    const { w } = scene();
    const r = orderRepair(w, ours(w), { what: "sails", men: SAIL_MEN });
    expect(r.ok).toBe(true);
    const left0 = ours(w).crew.bending!.sailmaker[0]!.left;
    for (let i = 0; i < 120; i++) stepWorld(w);
    expect(left0 - ours(w).crew.bending!.sailmaker[0]!.left).toBeCloseTo(120, 0);
    for (let i = 0; i < 2 * 1800; i++) stepWorld(w);
    expect(ours(w).crew.bending!.sailmaker).toHaveLength(0);
    expect(partyOf(ours(w), "sails")).toBeUndefined();
  });

  it("\"repair the sails with four men\" sends them unasked, and the first lieutenant says so", () => {
    const { s: session, w } = scene();
    const out = execute(session, "repair the sails with four men").join("\n");
    expect(out).toMatch(/Mr Robert Ashby, first lieutenant: Repair the sails, aye aye, sir: four men of the watch to the sailmaker\./);
    expect(partyOf(ours(w), "sails")).toBeDefined();
  });

  it("the god view lists the work in hand: the parties and the sailmaker's sails", () => {
    const { w } = scene();
    orderRepair(w, ours(w), { what: "sails", men: SAIL_MEN });
    const work = snapshot(w).ships[0]!.work!;
    expect(work).toContainEqual(expect.objectContaining({ id: "sails", men: SAIL_MEN }));
    expect(work).toContainEqual(expect.objectContaining({ id: "sailmaker:fore-topsail", left: 1800 }));
  });
});
