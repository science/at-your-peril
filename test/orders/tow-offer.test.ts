/**
 * The first lieutenant offers a tow (towing.md Q7; the-convoy-orders.md, 13): a prize of ours, or a consort, that
 * cannot make sail, near enough to pass a hawser, and nothing pressing us: "Shall we take her in tow?" Yes passes the tow.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

function scene(sails: "lost" | "whole"): { s: Session; w: World } {
  const r = startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  const s = r.session, w = s.clock.world;
  for (const v of w.ships.slice(1)) if (v.id !== "marie-jeanne") v.ship.x += 100_000;
  const mj = w.ships.find((v) => v.id === "marie-jeanne")!;
  const at = bodyToWorld(ours(w).ship, -1 * CABLE, 0.3 * CABLE);
  Object.assign(mj.ship, { x: at.x, y: at.y, u: 0, v: 0 });
  w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "taken";
  takePrize(w, mj);
  if (sails === "lost") for (const sl of Object.values(mj.ship.sails)) sl.lost = true;
  issueOrder(w, { kind: "heave-to" });
  Object.assign(ours(w).ship, { u: 0, v: 0 });
  return { s, w };
}

describe("the first lieutenant offers a tow", () => {
  it("a prize that cannot make sail, near enough: he offers once; yes passes the tow", () => {
    const { s, w } = scene("lost");
    const out = execute(s, "wait 1").join("\n");
    expect(out).toContain("Mr Robert Ashby, first lieutenant: The Marie-Jeanne can't make sail, sir: her canvas is all gone. Shall we take her in tow?");
    const yes = execute(s, "yes").join("\n");
    expect(yes).toMatch(/Mr Ashby \(1st Lieut\.\): .*tow/i);
    expect(w.tows?.some((t) => t.towed === "marie-jeanne")).toBe(true);
  });

  it("not for a prize that can make sail", () => {
    const { s } = scene("whole");
    expect(execute(s, "wait 2").join("\n")).not.toContain("Shall we take her in tow?");
  });

  it("asked no, he does not ask again", () => {
    const { s } = scene("lost");
    execute(s, "wait 1");
    execute(s, "no");
    expect(execute(s, "wait 5").join("\n")).not.toContain("Shall we take her in tow?");
  });
});
