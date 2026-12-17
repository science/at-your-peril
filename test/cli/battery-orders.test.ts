/**
 * The batteries from the deck (batteries.md, model 9; BA9d, the T90 agent's UAT fault 1): seen and named among the marks,
 * fired at by name or as the guns' target, and "make for" one answered as land.
 */
import { describe, expect, it } from "vitest";
import { ERQUY, raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { perceive } from "../../src/present/view.ts";
import { gunTarget } from "../../src/orders/firing.ts";
import { batteryOf } from "../../src/orders/battery.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const said = (lines: string[]) => lines.join("\n");

/** The level with the ship a mile north-west of the point, cleared for action. */
function offThePoint(): World {
  const w = raidLevel(1);
  const p = batteryOf(w, "erquy-point")!;
  ours(w).ship.x = p.x - 1300;
  ours(w).ship.y = p.y + 1300;
  return w;
}

describe("the batteries from the deck (BA9d)", () => {
  it("are seen among the marks, with their names, and named in the orders' context", () => {
    const w = offThePoint();
    stepWorld(w);
    const marks = perceive(w).marks.map((m) => m.name);
    expect(marks).toContain("the gun on the point");
    expect(marks).toContain("the battery on the cape");
    const ctx = contextFor(w);
    const cape = ctx.marks.find((m) => m.id === ERQUY)!;
    expect([cape.name, ...cape.aliases]).toContain("the battery");
  });

  it("engage the gun on the point: the guns laid on it, fired as they bear, no manoeuvre", () => {
    const w = offThePoint();
    const s = createSession(w, { autoPause: "off" });
    execute(s, "go");
    execute(s, "beat to quarters");
    for (let i = 0; i < 1200; i++) stepWorld(w);
    const answer = said(execute(s, "engage the gun on the point"));
    expect(answer).not.toMatch(/don't understand|nothing to fire at|Which mark/);
    expect(gunTarget(w)?.id).toBe("erquy-point");
    expect(ours(w).order?.spec.kind ?? null).not.toBe("keep-station");
  });

  it("fire at the battery: the level's battery, by its bare name", () => {
    const w = offThePoint();
    const s = createSession(w, { autoPause: "off" });
    execute(s, "go");
    execute(s, "beat to quarters");
    for (let i = 0; i < 1200; i++) stepWorld(w);
    expect(said(execute(s, "fire at the battery as they bear"))).not.toMatch(/don't understand|nothing to fire at/);
    expect(gunTarget(w)?.id).toBe(ERQUY);
  });

  it("make for the battery: it is ashore, and the master asks for a course", () => {
    const w = offThePoint();
    const s = createSession(w, { autoPause: "off" });
    expect(said(execute(s, "make for the battery"))).toMatch(/ashore, sir/);
  });
});
